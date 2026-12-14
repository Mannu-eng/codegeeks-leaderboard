import { query } from "./db";
import { getSettings, Settings } from "./settings";
import { addDays, dayKey, startOfDay, weekKey, weekStartKey } from "./time";

export interface PartnerLite {
  id: number; slug: string; name: string; contactPerson: string | null; hasLogo: boolean;
  status: "active" | "inactive"; createdAt: number; isSample: boolean;
}
export interface Ev { partnerId: number; at: number; points: number; kind: string; key: string | null; id: number; reason: string }
export interface Data {
  now: number; tz: string; settings: Settings;
  partners: PartnerLite[]; active: PartnerLite[];
  regs: { partnerId: number; at: number }[];
  events: Ev[];
  today: string; thisWeek: string;
}

export async function loadData(): Promise<Data> {
  const settings = await getSettings();
  const tz = settings.general.timezone;
  const [ps, regs, evs] = await Promise.all([
    query(`select id, slug, name, contact_person, (logo_data is not null) as has_logo, status, created_at, is_sample from partners order by name`),
    query(`select partner_id, coalesce(verified_at, registered_at) as t from registrations where status = 'verified' and deleted_at is null`),
    query(`select id, partner_id, points, kind, milestone_key, reason, earned_at from points_ledger where voided_at is null`),
  ]);
  const partners: PartnerLite[] = ps.map((p: any) => ({
    id: p.id, slug: p.slug, name: p.name, contactPerson: p.contact_person, hasLogo: !!p.has_logo,
    status: p.status, createdAt: +new Date(p.created_at), isSample: !!p.is_sample,
  }));
  const now = new Date();
  return {
    now: +now, tz, settings, partners, active: partners.filter((p) => p.status === "active"),
    regs: regs.map((r: any) => ({ partnerId: r.partner_id, at: +new Date(r.t) })),
    events: evs.map((e: any) => ({ id: e.id, partnerId: e.partner_id, at: +new Date(e.earned_at), points: e.points, kind: e.kind, key: e.milestone_key, reason: e.reason })),
    today: dayKey(now, tz), thisWeek: weekKey(now, tz),
  };
}

/* ───────────────────────── helpers ───────────────────────── */

export const windowOfDay = (d: Data, key: string): [number, number] => [+startOfDay(key, d.tz), +startOfDay(addDays(key, 1), d.tz)];
export const windowOfWeek = (d: Data, key: string): [number, number] => [+startOfDay(key, d.tz), +startOfDay(addDays(key, 7), d.tz)];

interface Agg { regs: number; points: number }
function aggregate(d: Data, from: number, to: number): Map<number, Agg> {
  const m = new Map<number, Agg>();
  for (const p of d.active) m.set(p.id, { regs: 0, points: 0 });
  for (const r of d.regs) if (r.at >= from && r.at < to) { const a = m.get(r.partnerId); if (a) a.regs++; }
  for (const e of d.events) if (e.at >= from && e.at < to) { const a = m.get(e.partnerId); if (a) a.points += e.points; }
  return m;
}

type Ranked = { p: PartnerLite } & Agg;
const byStanding = (a: Ranked, b: Ranked) => b.points - a.points || b.regs - a.regs || a.p.name.localeCompare(b.p.name);

function rankMap(d: Data, from: number, to: number): Map<number, number> {
  const agg = aggregate(d, from, to);
  const list: Ranked[] = d.active.filter((p) => p.createdAt < to).map((p) => ({ p, ...agg.get(p.id)! }));
  list.sort(byStanding);
  return new Map(list.map((r, i) => [r.p.id, i + 1]));
}

/* ───────────────────────── overall ───────────────────────── */

export interface OverallRow {
  position: number; prevPosition: number | null; change: number | null;
  partner: PartnerLite; registrations: number; points: number;
  weekRegs: number; prevWeekRegs: number; weekDelta: number; weekGrowthPct: number | null;
  todayRegs: number; todayPoints: number; weekPoints: number;
  lastActivity: number | null; onTrack: boolean;
}

export function overall(d: Data): OverallRow[] {
  const total = aggregate(d, 0, Infinity);
  const [ws, we] = windowOfWeek(d, d.thisWeek);
  const [pws, pwe] = windowOfWeek(d, addDays(d.thisWeek, -7));
  const [ds, de] = windowOfDay(d, d.today);
  const wk = aggregate(d, ws, we), pwk = aggregate(d, pws, pwe), td = aggregate(d, ds, de);
  const prev = rankMap(d, 0, ds); // standings at the start of today
  const last = new Map<number, number>();
  for (const r of d.regs) last.set(r.partnerId, Math.max(last.get(r.partnerId) ?? 0, r.at));
  const sevenDays = d.now - 7 * 86400_000;

  const list: Ranked[] = d.active.map((p) => ({ p, ...total.get(p.id)! }));
  list.sort(byStanding);
  return list.map((r, i) => {
    const w = wk.get(r.p.id)!, pw = pwk.get(r.p.id)!;
    const prevPos = r.p.createdAt >= ds ? null : prev.get(r.p.id) ?? null;
    return {
      position: i + 1, prevPosition: prevPos, change: prevPos == null ? null : prevPos - (i + 1),
      partner: r.p, registrations: r.regs, points: r.points,
      weekRegs: w.regs, prevWeekRegs: pw.regs, weekDelta: w.regs - pw.regs,
      weekGrowthPct: pw.regs > 0 ? Math.round(((w.regs - pw.regs) / pw.regs) * 100) : null,
      todayRegs: td.get(r.p.id)!.regs, todayPoints: td.get(r.p.id)!.points, weekPoints: w.points,
      lastActivity: last.get(r.p.id) ?? null,
      onTrack: (last.get(r.p.id) ?? 0) >= sevenDays,
    };
  });
}

export function overviewStats(d: Data) {
  const rows = overall(d);
  const totalRegs = rows.reduce((s, r) => s + r.registrations, 0);
  const totalPoints = rows.reduce((s, r) => s + r.points, 0);
  const top = rows[0] && rows[0].points > 0 ? rows[0] : null;
  return {
    partners: rows.length, registrations: totalRegs, points: totalPoints,
    activePartners: rows.filter((r) => r.onTrack).length,
    top: top ? { name: top.partner.name, slug: top.partner.slug, points: top.points, hasLogo: top.partner.hasLogo, id: top.partner.id } : null,
  };
}

/* ───────────────────────── daily / weekly boards ───────────────────────── */

export interface PeriodRow {
  rank: number; partner: PartnerLite; registrations: number; points: number;
  prevPoints: number; delta: number; isNew: boolean;
}
export interface PeriodBoard {
  kind: "daily" | "weekly"; key: string; prevKey: string; nextKey: string | null; isCurrent: boolean;
  rows: PeriodRow[]; totals: { registrations: number; points: number; scoring: number };
}

export function periodBoard(d: Data, kind: "daily" | "weekly", key: string): PeriodBoard {
  const win = kind === "daily" ? windowOfDay : windowOfWeek;
  const step = kind === "daily" ? 1 : 7;
  const prevKey = addDays(key, -step);
  const cur = aggregate(d, ...win(d, key));
  const prv = aggregate(d, ...win(d, prevKey));
  const list: Ranked[] = d.active.map((p) => ({ p, ...cur.get(p.id)! })).filter((r) => r.points > 0 || r.regs > 0);
  list.sort(byStanding);
  const currentKey = kind === "daily" ? d.today : d.thisWeek;
  const nextKey = key < currentKey ? addDays(key, step) : null;
  return {
    kind, key, prevKey, nextKey, isCurrent: key === currentKey,
    rows: list.map((r, i) => {
      const prevPoints = prv.get(r.p.id)!.points;
      return { rank: i + 1, partner: r.p, registrations: r.regs, points: r.points, prevPoints, delta: r.points - prevPoints, isNew: prevPoints === 0 };
    }),
    totals: { registrations: list.reduce((s, r) => s + r.regs, 0), points: list.reduce((s, r) => s + r.points, 0), scoring: list.length },
  };
}

export function weeklyChampion(d: Data) {
  const current = periodBoard(d, "weekly", d.thisWeek);
  const last = periodBoard(d, "weekly", addDays(d.thisWeek, -7));
  return { current: current.rows[0] ?? null, currentKey: d.thisWeek, last: last.rows[0] ?? null, lastKey: addDays(d.thisWeek, -7) };
}

/* ───────────────────────── partner profile ───────────────────────── */

export function partnerProfile(d: Data, slug: string) {
  const partner = d.partners.find((p) => p.slug === slug);
  if (!partner) return null;
  const rows = overall(d);
  const row = rows.find((r) => r.partner.id === partner.id) ?? null;
  const evs = d.events.filter((e) => e.partnerId === partner.id);
  const regsCount = d.regs.filter((r) => r.partnerId === partner.id).length;
  const points = evs.reduce((s, e) => s + e.points, 0);

  const breakdown = { registration: 0, milestone: 0, campaign: 0, bonus: 0, adjustment: 0 } as Record<string, number>;
  for (const e of evs) breakdown[e.kind] = (breakdown[e.kind] ?? 0) + e.points;

  const milestones = d.settings.scoring.milestones.map((m) => {
    const ev = evs.find((e) => e.kind === "milestone" && e.key === `m${m.count}`);
    return { count: m.count, bonus: m.bonus, achievedAt: ev ? ev.at : null };
  });
  const next = milestones.find((m) => m.achievedAt == null) ?? null;

  // Previous leaderboard positions: standings at the end of each of the last 14 days (today = live).
  const history: { key: string; rank: number | null; points: number }[] = [];
  for (let i = 13; i >= 0; i--) {
    const key = addDays(d.today, -i);
    const end = i === 0 ? Infinity : +startOfDay(addDays(key, 1), d.tz);
    if (partner.status !== "active") { history.push({ key, rank: null, points: 0 }); continue; }
    const rm = rankMap(d, 0, end);
    const pts = evs.filter((e) => e.at < end).reduce((s, e) => s + e.points, 0);
    history.push({ key, rank: partner.createdAt < end ? rm.get(partner.id) ?? null : null, points: pts });
  }

  const dailyBoard = periodBoard(d, "daily", d.today).rows.find((r) => r.partner.id === partner.id) ?? null;
  const weeklyBoard = periodBoard(d, "weekly", d.thisWeek).rows.find((r) => r.partner.id === partner.id) ?? null;
  return { partner, row, total: points, registrations: regsCount, breakdown, milestones, nextMilestone: next, history, dailyBoard, weeklyBoard, totalPartners: rows.length };
}

/* ───────────────────────── analytics ───────────────────────── */

export function analytics(d: Data) {
  const days = 30, weeks = 12;
  const dayKeys = Array.from({ length: days }, (_, i) => addDays(d.today, i - (days - 1)));
  const weekKeys = Array.from({ length: weeks }, (_, i) => addDays(d.thisWeek, (i - (weeks - 1)) * 7));
  const dKeyOf = (t: number) => dayKey(new Date(t), d.tz);
  const activeIds = new Set(d.active.map((p) => p.id));

  const dailyMap = new Map(dayKeys.map((k) => [k, { registrations: 0, points: 0 }]));
  const weeklyMap = new Map(weekKeys.map((k) => [k, { registrations: 0, points: 0 }]));
  for (const r of d.regs) {
    if (!activeIds.has(r.partnerId)) continue;
    const k = dKeyOf(r.at);
    const dm = dailyMap.get(k); if (dm) dm.registrations++;
    const wm = weeklyMap.get(weekStartKey(k)); if (wm) wm.registrations++;
  }
  for (const e of d.events) {
    if (!activeIds.has(e.partnerId)) continue;
    const k = dKeyOf(e.at);
    const dm = dailyMap.get(k); if (dm) dm.points += e.points;
    const wm = weeklyMap.get(weekStartKey(k)); if (wm) wm.points += e.points;
  }

  let cum = d.regs.filter((r) => activeIds.has(r.partnerId) && dKeyOf(r.at) < dayKeys[0]).length;
  const daily = dayKeys.map((k) => { const v = dailyMap.get(k)!; cum += v.registrations; return { key: k, ...v, cumulative: cum }; });
  const weekly = weekKeys.map((k) => ({ key: k, ...weeklyMap.get(k)! }));

  const rows = overall(d);
  const comparison = rows.map((r) => ({ name: r.partner.name, slug: r.partner.slug, registrations: r.registrations, points: r.points, weekRegs: r.weekRegs }));

  const kinds = { registration: 0, milestone: 0, campaign: 0, bonus: 0, adjustment: 0 } as Record<string, number>;
  for (const e of d.events) if (activeIds.has(e.partnerId)) kinds[e.kind] += e.points;

  // Performance history: weekly points for the top 5 partners over the last 8 weeks
  const top5 = rows.slice(0, 5);
  const histWeeks = weekKeys.slice(-8);
  const perf = histWeeks.map((wk) => {
    const [from, to] = windowOfWeek(d, wk);
    const agg = aggregate(d, from, to);
    const rec: Record<string, any> = { key: wk };
    for (const r of top5) rec[r.partner.name] = agg.get(r.partner.id)?.points ?? 0;
    return rec;
  });
  return { daily, weekly, comparison, kinds, perf, top5: top5.map((r) => r.partner.name), totalPartners: rows.length };
}
