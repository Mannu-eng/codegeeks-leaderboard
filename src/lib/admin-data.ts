import { query } from "./db";
import { fmtDateTime } from "./time";
import type { AdminReg } from "@/components/admin/Registrations";

export async function adminPartners() {
  const rows = await query<any>(`
    select p.id, p.name, p.slug, p.contact_person, p.contact_email, p.contact_phone, (p.logo_data is not null) as has_logo, p.status, p.is_sample,
      (select count(*)::int from registrations r where r.partner_id = p.id and r.status = 'verified' and r.deleted_at is null) as regs,
      (select coalesce(sum(points),0)::int from points_ledger l where l.partner_id = p.id and l.voided_at is null) as points
    from partners p order by p.name`);
  return rows.map((p) => ({ id: p.id, name: p.name, slug: p.slug, contactPerson: p.contact_person, contactEmail: p.contact_email, contactPhone: p.contact_phone, hasLogo: !!p.has_logo, status: p.status, isSample: p.is_sample, registrations: p.regs, points: p.points }));
}

export async function adminRegistrations(tz: string, limit = 500): Promise<{ rows: AdminReg[]; fmt: Record<number, string> }> {
  const rows = await query<any>(`select r.id, r.partner_id, p.name as partner, r.participant_name, r.participant_email, r.participant_phone, r.status, r.registered_at, r.verified_at, r.notes
    from registrations r join partners p on p.id = r.partner_id where r.deleted_at is null order by r.registered_at desc, r.id desc limit $1`, [limit]);
  const fmt: Record<number, string> = {};
  const out = rows.map((r) => { fmt[r.id] = fmtDateTime(r.registered_at, tz); return { id: r.id, partnerId: r.partner_id, partner: r.partner, name: r.participant_name, email: r.participant_email, phone: r.participant_phone, status: r.status, registeredAt: new Date(r.registered_at).toISOString(), verifiedAt: r.verified_at ? new Date(r.verified_at).toISOString() : null, notes: r.notes } as AdminReg; });
  return { rows: out, fmt };
}
