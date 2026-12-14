import Link from "next/link";
import { loadData, overall, periodBoard } from "@/lib/leaderboard";
import { adminRegistrations } from "@/lib/admin-data";
import { query } from "@/lib/db";
import { fmtDateTime } from "@/lib/time";
import { StatCard } from "@/components/ui";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { RegistrationTable } from "@/components/admin/Registrations";

export default async function AdminHome() {
  const d = await loadData();
  const { rows, fmt } = await adminRegistrations(d.tz, 300);
  const pending = rows.filter((r) => r.status === "pending");
  const todays = periodBoard(d, "daily", d.today).totals, week = periodBoard(d, "weekly", d.thisWeek).totals;
  const audit = await query<any>("select created_at, actor, action, entity, entity_id from audit_log order by id desc limit 8");
  const o = overall(d);
  return (
    <>
      <AdminHeader title="Control room" subtitle="Verify registrations, award points, manage partners and announcements." />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <StatCard label="Awaiting verification" value={pending.length} accent={pending.length > 0} hint={pending.length ? "needs review" : "all clear"} />
        <StatCard label="Registrations today" value={todays.registrations} hint={`${todays.points} pts`} />
        <StatCard label="Registrations this week" value={week.registrations} hint={`${week.points} pts`} />
        <StatCard label="Partners" value={o.length} />
        <StatCard label="Total points" value={o.reduce((s, r) => s + r.points, 0)} />
      </div>

      <section className="mt-10">
        <div className="mb-3 flex items-center justify-between"><h2 className="h-display text-2xl">Verification queue</h2><Link href="/admin/registrations" className="btn btn-sm">All registrations →</Link></div>
        <RegistrationTable rows={pending} fmt={fmt} compact />
      </section>

      <section className="mt-10 grid gap-6 lg:grid-cols-2">
        <div className="card card-pad">
          <h2 className="h-display mb-4 text-2xl">Analytics & exports</h2>
          <p className="mb-4 text-sm text-zinc-500">Daily, weekly and overall analytics are on the <Link href="/analytics" className="text-brand-soft underline">Analytics page</Link>. Download data as CSV (opens directly in Excel):</p>
          <div className="flex flex-wrap gap-2">
            {[["leaderboard", "Leaderboard"], ["registrations", "Registrations"], ["points", "Points ledger"], ["audit", "Audit log"]].map(([t, l]) => <a key={t} className="btn btn-sm" href={`/api/admin/export?type=${t}`}>↓ {l}</a>)}
          </div>
        </div>
        <div className="card card-pad">
          <h2 className="h-display mb-4 text-2xl">Recent activity</h2>
          <ul className="space-y-2 text-sm">{audit.map((a: any, i: number) => <li key={i} className="flex justify-between gap-3"><span className="truncate text-zinc-300">{a.action} <span className="text-zinc-600">· {a.actor}</span></span><span className="num shrink-0 text-xs text-zinc-600">{fmtDateTime(a.created_at, d.tz)}</span></li>)}{!audit.length && <li className="text-zinc-600">Nothing yet.</li>}</ul>
        </div>
      </section>
    </>
  );
}
