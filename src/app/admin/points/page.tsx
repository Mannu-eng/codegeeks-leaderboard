import { query } from "@/lib/db";
import { adminPartners } from "@/lib/admin-data";
import { getSettings } from "@/lib/settings";
import { fmtDateTime } from "@/lib/time";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { AwardForm, LedgerTable } from "@/components/admin/Points";
export default async function Page() {
  const s = await getSettings();
  const partners = (await adminPartners()).filter((p) => p.status === "active");
  const rows = await query<any>(`select l.id, p.name as partner, l.kind, l.points, l.reason, l.earned_at, l.created_by, l.voided_at, l.void_reason from points_ledger l join partners p on p.id = l.partner_id order by l.earned_at desc, l.id desc limit 200`);
  return (
    <>
      <AdminHeader title="Points" subtitle="Award campaign points and bonuses, or correct a score with an adjustment. Every entry is kept in the ledger — voiding never deletes history."><a className="btn btn-sm" href="/api/admin/export?type=points">↓ Export ledger</a></AdminHeader>
      <div className="space-y-8">
        <AwardForm partners={partners.map((p) => ({ id: p.id, name: p.name }))} scoring={s.scoring} />
        <LedgerTable rows={rows.map((r) => ({ id: r.id, partner: r.partner, kind: r.kind, points: r.points, reason: r.reason, when: fmtDateTime(r.earned_at, s.general.timezone), by: r.created_by, voided: !!r.voided_at, voidReason: r.void_reason }))} />
      </div>
    </>
  );
}
