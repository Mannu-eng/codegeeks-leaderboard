import { isUniqueViolation, one, query, tx, Queryable } from "./db";
import { audit } from "./audit";
import { getSettings, saveSetting, Settings } from "./settings";
import { syncAllPartners, syncPartner } from "./scoring";
import { MAX_LOGO_BYTES, parseLogo, slugify } from "./validation";
import { localInputToDate } from "./time";
import { z } from "zod";
import { awardSchema, partnerSchema, registrationSchema } from "./validation";

export class UserError extends Error {
  status: number;
  constructor(message: string, status = 400) { super(message); this.status = status; }
}

/* ─────────── Partners ─────────── */

export async function createPartner(input: z.infer<typeof partnerSchema>, actor: string) {
  const logo = input.logoDataUrl ? parseLogo(input.logoDataUrl) : null;
  return tx(async (q) => {
    let slug = slugify(input.name);
    const taken = await q.query(`select 1 from partners where slug = $1`, [slug]);
    if (taken.length) slug = `${slug}-${Math.random().toString(36).slice(2, 6)}`;
    try {
      const [row] = await q.query<{ id: number }>(
        `insert into partners (slug, name, contact_person, contact_email, contact_phone, logo_mime, logo_data, status)
         values ($1,$2,$3,$4,$5,$6,$7,$8) returning id`,
        [slug, input.name, input.contactPerson ?? null, input.contactEmail ?? null, input.contactPhone ?? null, logo?.mime ?? null, logo?.data ?? null, input.status ?? "active"]
      );
      await audit(q, actor, "partner.create", "partner", row.id, { name: input.name });
      return { id: row.id, slug };
    } catch (e) {
      if (isUniqueViolation(e)) throw new UserError("A community partner with this name already exists");
      throw e;
    }
  });
}

export async function updatePartner(id: number, input: z.infer<typeof partnerSchema>, actor: string) {
  return tx(async (q) => {
    const existing = await q.query(`select * from partners where id = $1`, [id]);
    if (!existing.length) throw new UserError("Partner not found", 404);
    const logo = input.logoDataUrl ? parseLogo(input.logoDataUrl) : null;
    try {
      await q.query(
        `update partners set name=$2, contact_person=$3, contact_email=$4, contact_phone=$5, status=coalesce($6,status),
           logo_mime = case when $9::boolean then null when $7::text is not null then $7 else logo_mime end,
           logo_data = case when $9::boolean then null when $8::text is not null then $8 else logo_data end
         where id = $1`,
        [id, input.name, input.contactPerson ?? null, input.contactEmail ?? null, input.contactPhone ?? null, input.status ?? null, logo?.mime ?? null, logo?.data ?? null, !!input.removeLogo]
      );
    } catch (e) {
      if (isUniqueViolation(e)) throw new UserError("A community partner with this name already exists");
      throw e;
    }
    await audit(q, actor, "partner.update", "partner", id, { name: input.name, status: input.status, logoChanged: !!logo || !!input.removeLogo });
  });
}

export async function clearSampleData(actor: string) {
  return tx(async (q) => {
    const r = await q.query<{ n: number }>(`select count(*)::int as n from partners where is_sample`);
    await q.query(`delete from partners where is_sample`);
    await audit(q, actor, "sample.clear", "partner", undefined, { partnersRemoved: r[0].n });
    return r[0].n;
  });
}

/* ─────────── Registrations ─────────── */

async function duplicateMessage(q: Queryable, email: string, phone: string | null | undefined, excludeId?: number) {
  const rows = await q.query<{ name: string; status: string }>(
    `select p.name, r.status from registrations r join partners p on p.id = r.partner_id
      where r.deleted_at is null and r.status <> 'rejected' and r.id <> coalesce($3, -1)
        and (lower(r.participant_email) = lower($1)
             or ($2::text is not null and $2::text <> '' and regexp_replace(r.participant_phone,'[^0-9]','','g') = regexp_replace($2,'[^0-9]','','g')))
      limit 1`,
    [email, phone ?? null, excludeId ?? null]
  );
  return rows[0] ? `Duplicate: this participant is already registered under ${rows[0].name} (${rows[0].status}).` : null;
}

export async function addRegistration(input: z.infer<typeof registrationSchema>, actor: string) {
  const settings = await getSettings();
  return tx(async (q) => {
    const partner = await q.query<{ id: number; status: string; name: string }>(`select id, status, name from partners where id = $1`, [input.partnerId]);
    if (!partner.length) throw new UserError("Partner not found", 404);
    if (partner[0].status !== "active") throw new UserError("This partner is inactive");
    const dup = await duplicateMessage(q, input.participantEmail, input.participantPhone);
    if (dup) throw new UserError(dup, 409);

    const at = input.registeredAt ? localInputToDate(input.registeredAt, settings.general.timezone) : new Date();
    if (Number.isNaN(+at)) throw new UserError("Invalid registration time");
    if (+at > Date.now() + 5 * 60_000) throw new UserError("Registration time cannot be in the future");
    const verifiedAt = input.verifyNow ? at : null;
    try {
      const [row] = await q.query<{ id: number }>(
        `insert into registrations (partner_id, participant_name, participant_email, participant_phone, status, registered_at, verified_at, verified_by, notes)
         values ($1,$2,$3,$4,$5,$6,$7,$8,$9) returning id`,
        [input.partnerId, input.participantName, input.participantEmail, input.participantPhone ?? null, input.verifyNow ? "verified" : "pending", at, verifiedAt, input.verifyNow ? actor : null, input.notes ?? null]
      );
      await syncPartner(q, input.partnerId, settings.scoring, actor);
      await audit(q, actor, "registration.add", "registration", row.id, { partner: partner[0].name, email: input.participantEmail, verified: !!input.verifyNow });
      return { id: row.id };
    } catch (e) {
      if (isUniqueViolation(e)) throw new UserError("Duplicate: this participant is already registered", 409);
      throw e;
    }
  });
}

export async function setRegistrationStatus(id: number, status: "verified" | "rejected" | "pending", actor: string) {
  const settings = await getSettings();
  return tx(async (q) => {
    const rows = await q.query<any>(`select * from registrations where id = $1 and deleted_at is null`, [id]);
    if (!rows.length) throw new UserError("Registration not found", 404);
    const reg = rows[0];
    if (reg.status === status) return;
    if (status !== "rejected") {
      const dup = await duplicateMessage(q, reg.participant_email, reg.participant_phone, id);
      if (dup) throw new UserError(dup, 409);
    }
    try {
      await q.query(
        `update registrations set status = $2,
           verified_at = case when $2 = 'verified' then now() else null end,
           verified_by = case when $2 = 'verified' then $3 else null end
         where id = $1`,
        [id, status, actor]
      );
    } catch (e) {
      if (isUniqueViolation(e)) throw new UserError("Duplicate: this participant is already registered", 409);
      throw e;
    }
    await syncPartner(q, reg.partner_id, settings.scoring, actor);
    await audit(q, actor, `registration.${status}`, "registration", id, { from: reg.status, email: reg.participant_email });
  });
}

export async function deleteRegistration(id: number, reason: string, actor: string) {
  if (!reason || reason.trim().length < 3) throw new UserError("A reason is required to delete a registration");
  const settings = await getSettings();
  return tx(async (q) => {
    const rows = await q.query<any>(`select * from registrations where id = $1 and deleted_at is null`, [id]);
    if (!rows.length) throw new UserError("Registration not found", 404);
    const reg = rows[0];
    await q.query(`update registrations set deleted_at = now(), deleted_by = $2, delete_reason = $3 where id = $1`, [id, actor, reason.trim()]);
    await syncPartner(q, reg.partner_id, settings.scoring, actor);
    await audit(q, actor, "registration.delete", "registration", id, {
      reason: reason.trim(), partnerId: reg.partner_id, name: reg.participant_name, email: reg.participant_email, status: reg.status, registeredAt: reg.registered_at,
    });
  });
}

/* ─────────── Points awards / adjustments ─────────── */

export async function awardPoints(input: z.infer<typeof awardSchema>, actor: string) {
  const settings = await getSettings();
  let points: number, kind: "campaign" | "bonus" | "adjustment", label: string;
  switch (input.type) {
    case "campaignSuccess": points = settings.scoring.campaignSuccess; kind = "campaign"; label = "Successful promotional campaign"; break;
    case "campaignOutstanding": points = settings.scoring.campaignOutstanding; kind = "bonus"; label = "Outstanding promotional performance"; break;
    case "bonus": points = input.points ?? 0; kind = "bonus"; label = "Bonus"; break;
    default: points = input.points ?? 0; kind = "adjustment"; label = "Adjustment";
  }
  if (!points) throw new UserError("Points must be a non-zero number");
  if (input.type === "bonus" && points < 0) throw new UserError("Bonus points must be positive — use an adjustment for deductions");
  return tx(async (q) => {
    const partner = await q.query(`select name from partners where id = $1`, [input.partnerId]);
    if (!partner.length) throw new UserError("Partner not found", 404);
    const [row] = await q.query<{ id: number }>(
      `insert into points_ledger (partner_id, points, kind, reason, created_by) values ($1,$2,$3,$4,$5) returning id`,
      [input.partnerId, points, kind, `${label}: ${input.reason}`, actor]
    );
    await audit(q, actor, "points.award", "ledger", row.id, { partner: partner[0].name, points, kind, reason: input.reason });
    return { id: row.id, points };
  });
}

export async function voidLedgerEntry(id: number, reason: string, actor: string) {
  if (!reason || reason.trim().length < 3) throw new UserError("A reason is required");
  return tx(async (q) => {
    const rows = await q.query<any>(`select * from points_ledger where id = $1`, [id]);
    if (!rows.length) throw new UserError("Entry not found", 404);
    const e = rows[0];
    if (e.voided_at) throw new UserError("Entry is already voided");
    if (e.kind === "registration" || e.kind === "milestone")
      throw new UserError("Registration and milestone points follow registration status — reject or delete the registration, or add an adjustment instead");
    await q.query(`update points_ledger set voided_at = now(), void_reason = $2 where id = $1`, [id, reason.trim()]);
    await audit(q, actor, "points.void", "ledger", id, { points: e.points, reason: reason.trim() });
  });
}

/* ─────────── Settings ─────────── */

export async function saveScoring(cfg: Settings["scoring"], actor: string) {
  return tx(async (q) => {
    const sorted = { ...cfg, milestones: [...cfg.milestones].sort((a, b) => a.count - b.count) };
    await saveSetting(q, "scoring", sorted);
    // Re-evaluate milestones against the new thresholds (registration points already awarded keep their original value).
    await syncAllPartners(q, sorted, actor);
    await audit(q, actor, "settings.scoring", "settings", "scoring", sorted as any);
  });
}

export async function saveAnnouncementSettings(
  v: Settings["announcements"] & { timezone: string },
  actor: string
) {
  const { timezone, ...ann } = v;
  return tx(async (q) => {
    await saveSetting(q, "announcements", ann);
    await saveSetting(q, "general", { timezone });
    await audit(q, actor, "settings.announcements", "settings", "announcements", { ...ann, timezone } as any);
  });
}

export { one, query };
export { MAX_LOGO_BYTES };
