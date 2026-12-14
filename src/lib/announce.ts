import { one, query, tx } from "./db";
import { audit } from "./audit";
import { getSettings } from "./settings";
import { loadData, periodBoard, Data } from "./leaderboard";
import { addDays, dayKey, fmtDayLong, fmtWeekRange, startOfDay, weekStartKey } from "./time";
import { UserError } from "./services";

const MEDALS = ["🥇", "🥈", "🥉"];
const pts = (n: number) => `${n} ${n === 1 ? "Point" : "Points"}`;

export function buildMessage(d: Data, kind: "daily" | "weekly", key: string, opts: { siteUrl?: string } = {}): string {
  const board = periodBoard(d, kind, key);
  const top = board.rows.slice(0, 5);
  const title = kind === "daily" ? "🏆 DAILY TOP 5" : "🏆 WEEKLY TOP 5";
  const when = kind === "daily" ? fmtDayLong(key) : `Week of ${fmtWeekRange(key)}`;
  const lines: string[] = ["🏁 CODEGEEKS COMMUNITY PARTNER CHAMPIONSHIP", "", title, `📅 ${when}`, ""];
  if (!top.length) {
    lines.push(
      kind === "daily" ? "No verified registrations have been recorded today — the grid is wide open!" : "No verified registrations were recorded this week — the grid is wide open!",
      "", "Every registration counts. Every point matters."
    );
  } else {
    top.forEach((r, i) => lines.push(`${i < 3 ? MEDALS[i] + " " : ""}${i + 1}. ${r.partner.name} — ${pts(r.points)}`));
    lines.push("");
    lines.push(kind === "weekly" ? `Congratulations to our weekly champion, ${top[0].partner.name}, and to all our top performers!` : "Congratulations to our top performers!");
    lines.push("");
    lines.push("The race isn’t over yet. Keep pushing those registrations and climbing the leaderboard!");
  }
  if (opts.siteUrl) lines.push("", `📊 Full standings: ${opts.siteUrl.replace(/\/$/, "")}/leaderboard`);
  lines.push("", "— Team CodeGeeks");
  return lines.join("\n");
}

const siteUrl = () => process.env.SITE_URL || process.env.NEXT_PUBLIC_SITE_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : undefined);

/** Generate (or refresh a not-yet-published) announcement for the given period. */
export async function generateAnnouncement(kind: "daily" | "weekly", key: string, actor: string, opts: { forceStatus?: "draft" | "approved" } = {}) {
  const d = await loadData();
  const message = buildMessage(d, kind, key, { siteUrl: siteUrl() });
  const requireApproval = d.settings.announcements.requireApproval;
  return tx(async (q) => {
    const existing = await q.query<any>(`select id, status from announcements where kind=$1 and period_key=$2`, [kind, key]);
    if (existing.length) {
      if (existing[0].status === "published") throw new UserError("This announcement is already published");
      await q.query(`update announcements set message=$2, updated_at=now() where id=$1`, [existing[0].id, message]);
      await audit(q, actor, "announcement.regenerate", "announcement", existing[0].id, { kind, key });
      return { id: existing[0].id as number, created: false };
    }
    const status = opts.forceStatus ?? (requireApproval ? "draft" : "approved");
    const [row] = await q.query<{ id: number }>(
      `insert into announcements (kind, period_key, message, status) values ($1,$2,$3,$4) on conflict (kind, period_key) do nothing returning id`,
      [kind, key, message, status]
    );
    if (!row) return { id: (await q.query<any>(`select id from announcements where kind=$1 and period_key=$2`, [kind, key]))[0].id as number, created: false };
    await audit(q, actor, "announcement.generate", "announcement", row.id, { kind, key, status });
    return { id: row.id, created: true };
  });
}

/** Called by the cron endpoint (and lazily by the Announcement Centre). Idempotent. */
export async function runTick(now = new Date()) {
  const settings = await getSettings();
  const { announcements: a, general } = settings;
  const tz = general.timezone;
  const out: { kind: string; key: string; id: number; created: boolean; delivered?: string }[] = [];
  const today = dayKey(now, tz);
  const atTime = (key: string, hhmm: string) => {
    const [h, m] = hhmm.split(":").map(Number);
    return new Date(+startOfDay(key, tz) + (h * 60 + m) * 60_000);
  };

  if (a.dailyEnabled && now >= atTime(today, a.dailyTime)) {
    const r = await generateAnnouncement("daily", today, "scheduler");
    out.push({ kind: "daily", key: today, ...r });
  }
  if (a.weeklyEnabled) {
    // Most recent occurrence of (weeklyDay, weeklyTime) that is not in the future, within the last 48h.
    for (let i = 0; i < 7; i++) {
      const k = addDays(today, -i);
      const [y, m, dd] = k.split("-").map(Number);
      if (new Date(Date.UTC(y, m - 1, dd)).getUTCDay() !== a.weeklyDay) continue;
      const at = atTime(k, a.weeklyTime);
      if (at > now) continue;
      if (+now - +at > 48 * 3600_000) break;
      const periodKey = a.weeklyDay === 1 ? addDays(weekStartKey(k), -7) : weekStartKey(k);
      const r = await generateAnnouncement("weekly", periodKey, "scheduler");
      out.push({ kind: "weekly", key: periodKey, ...r });
      break;
    }
  }

  // Auto-delivery only when approval isn't required AND the Business API is configured and selected.
  if (!a.requireApproval && a.delivery === "cloud_api") {
    for (const o of out.filter((x) => x.created)) {
      try { await sendViaCloudApi(o.id, "scheduler"); o.delivered = "cloud_api"; } catch (e: any) { o.delivered = `failed: ${e.message}`; }
    }
  }
  return out;
}

export async function listAnnouncements(limit = 30) {
  return query<any>(
    `select id, kind, period_key, message, status, generated_at, updated_at, approved_by, approved_at, published_by, published_at, delivery, delivery_note
       from announcements order by generated_at desc, id desc limit $1`, [limit]);
}

export async function approveAnnouncement(id: number, actor: string, message?: string) {
  return tx(async (q) => {
    const r = await q.query<any>(`select status from announcements where id=$1`, [id]);
    if (!r.length) throw new UserError("Announcement not found", 404);
    if (r[0].status === "published") throw new UserError("Already published");
    await q.query(
      `update announcements set status='approved', approved_by=$2, approved_at=now(), updated_at=now(), message=coalesce($3, message) where id=$1`,
      [id, actor, message ?? null]
    );
    await audit(q, actor, "announcement.approve", "announcement", id, message ? { edited: true } : undefined);
  });
}

export async function editAnnouncement(id: number, message: string, actor: string) {
  if (message.trim().length < 10 || message.length > 4000) throw new UserError("Message must be 10–4000 characters");
  return tx(async (q) => {
    const r = await q.query<any>(`select status from announcements where id=$1`, [id]);
    if (!r.length) throw new UserError("Announcement not found", 404);
    if (r[0].status === "published") throw new UserError("Already published");
    await q.query(`update announcements set message=$2, status='draft', approved_by=null, approved_at=null, updated_at=now() where id=$1`, [id, message]);
    await audit(q, actor, "announcement.edit", "announcement", id);
  });
}

export async function markPublished(id: number, actor: string, delivery: "manual" | "cloud_api", note?: string) {
  return tx(async (q) => {
    const r = await q.query<any>(`select status from announcements where id=$1`, [id]);
    if (!r.length) throw new UserError("Announcement not found", 404);
    if (r[0].status === "draft") throw new UserError("Approve the announcement before publishing");
    await q.query(
      `update announcements set status='published', published_by=$2, published_at=now(), delivery=$3, delivery_note=$4, updated_at=now() where id=$1`,
      [id, actor, delivery, note ?? null]
    );
    await audit(q, actor, "announcement.publish", "announcement", id, { delivery });
  });
}

export async function skipAnnouncement(id: number, actor: string) {
  await query(`update announcements set status='skipped', updated_at=now() where id=$1 and status <> 'published'`, [id]);
  await audit(null, actor, "announcement.skip", "announcement", id);
}

/** Optional: WhatsApp Business Cloud API (Groups API). Works only for groups created through the API — NOT existing Communities. */
export function cloudApiConfigured() {
  return !!(process.env.WHATSAPP_TOKEN && process.env.WHATSAPP_PHONE_NUMBER_ID && process.env.WHATSAPP_GROUP_ID);
}
export async function sendViaCloudApi(id: number, actor: string) {
  if (!cloudApiConfigured()) throw new UserError("WhatsApp Business API is not configured (WHATSAPP_TOKEN, WHATSAPP_PHONE_NUMBER_ID, WHATSAPP_GROUP_ID)");
  const a = await one<any>(`select * from announcements where id=$1`, [id]);
  if (!a) throw new UserError("Announcement not found", 404);
  if (a.status === "draft") throw new UserError("Approve the announcement before sending");
  if (a.status === "published") throw new UserError("Already published");
  const res = await fetch(`https://graph.facebook.com/${process.env.WHATSAPP_API_VERSION || "v23.0"}/${process.env.WHATSAPP_PHONE_NUMBER_ID}/messages`, {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.WHATSAPP_TOKEN}`, "Content-Type": "application/json" },
    body: JSON.stringify({ messaging_product: "whatsapp", recipient_type: "group", to: process.env.WHATSAPP_GROUP_ID, type: "text", text: { body: a.message } }),
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new UserError(`WhatsApp API error: ${body?.error?.message ?? res.status}`, 502);
  await markPublished(id, actor, "cloud_api", body?.messages?.[0]?.id);
}
