import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { loadData, partnerProfile } from "@/lib/leaderboard";
import { query } from "@/lib/db";
import { fmtDateTime, fmtDayShort, fmtDateTimeLong } from "@/lib/time";
import { Delta, PartnerAvatar, PositionBadge, StatCard, StatusPill } from "@/components/ui";
import { RankChart } from "@/components/Charts";
import { LiveRefresh } from "@/components/LiveRefresh";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  return { title: slug.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()) };
}

const maskName = (n: string) => { const p = n.trim().split(/\s+/); return p.length > 1 ? `${p[0]} ${p[p.length - 1][0]}.` : p[0]; };
const KIND_LABEL: Record<string, string> = { registration: "Verified registrations", milestone: "Milestone bonuses", campaign: "Campaign points", bonus: "Bonus points", adjustment: "Adjustments" };

export default async function PartnerPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const d = await loadData();
  const prof = partnerProfile(d, slug);
  if (!prof) notFound();
  const { partner, row } = prof;

  const history = await query<any>(
    `select id, participant_name, coalesce(verified_at, registered_at) as t from registrations
      where partner_id=$1 and status='verified' and deleted_at is null order by coalesce(verified_at, registered_at) desc limit 40`, [partner.id]);
  const contact = (await query<any>("select contact_person from partners where id=$1", [partner.id]))[0]?.contact_person as string | null;
  const bonusEvents = d.events.filter((e) => e.partnerId === partner.id && e.kind !== "registration" && e.kind !== "milestone").sort((a, b) => b.at - a.at).slice(0, 10);
  const total = prof.total || 1;
  const rankData = prof.history.map((h) => ({ label: fmtDayShort(h.key), rank: h.rank }));
  const prevPositions = prof.history.slice(0, -1).filter((h) => h.rank != null).slice(-5).reverse();

  return (
    <div className="space-y-8">
      <Link href="/partners" className="text-sm text-zinc-500 hover:text-zinc-200">← All partners</Link>

      <section className="card relative overflow-hidden p-6 sm:p-8">
        <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-brand/15 blur-3xl" />
        <div className="relative flex flex-wrap items-center gap-6">
          <PartnerAvatar id={partner.id} name={partner.name} hasLogo={partner.hasLogo} size={84} />
          <div className="min-w-0 flex-1">
            <p className="eyebrow mb-1">Community partner{partner.status === "inactive" ? " · inactive" : ""}</p>
            <h1 className="h-display text-4xl sm:text-5xl">{partner.name}</h1>
            <p className="mt-2 text-sm text-zinc-400">{contact ? <>Contact person: <span className="text-zinc-200">{contact}</span></> : "No contact person listed"}</p>
          </div>
          {row && (
            <div className="flex items-center gap-4">
              <div className="text-center"><p className="eyebrow !text-[11px]">Position</p>
                <div className="mt-1 flex items-center gap-2"><PositionBadge n={row.position} size="lg" /><span className="num text-sm text-zinc-500">/ {prof.totalPartners}</span></div></div>
              <div className="text-center"><p className="eyebrow !text-[11px]">Movement</p><div className="mt-2.5"><Delta value={row.change} /></div></div>
              <StatusPill onTrack={row.onTrack} />
            </div>
          )}
        </div>
        <div className="mt-6"><LiveRefresh /></div>
      </section>

      <section className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-5">
        <StatCard label="Verified registrations" value={prof.registrations} />
        <StatCard label="Championship points" value={prof.total} accent />
        <StatCard label="Today" value={prof.dailyBoard ? prof.dailyBoard.points : 0} hint={`${prof.dailyBoard?.registrations ?? 0} registrations`} />
        <StatCard label="This week" value={prof.weeklyBoard ? prof.weeklyBoard.points : 0} hint={`${prof.weeklyBoard?.registrations ?? 0} registrations`} />
        <StatCard label="Weekly growth" value={row?.weekGrowthPct != null ? `${row.weekGrowthPct > 0 ? "+" : ""}${row.weekGrowthPct}%` : "—"} hint={row ? `${row.weekRegs} vs ${row.prevWeekRegs} last week` : undefined} />
      </section>

      <section className="grid gap-6 lg:grid-cols-2">
        <div className="card card-pad">
          <p className="eyebrow mb-1">Points breakdown</p>
          <h2 className="h-display text-2xl">How the score is built</h2>
          <ul className="mt-5 space-y-4">
            {Object.entries(prof.breakdown).map(([k, v]) => (
              <li key={k}>
                <div className="mb-1.5 flex justify-between text-sm"><span className="text-zinc-300">{KIND_LABEL[k]}</span><span className="num font-semibold text-white">{v > 0 ? "+" : ""}{v}</span></div>
                <div className="h-1.5 overflow-hidden rounded-full bg-asphalt"><div className="h-full rounded-full bg-brand" style={{ width: `${Math.max(0, Math.min(100, (v / total) * 100))}%` }} /></div>
              </li>
            ))}
          </ul>
          <div className="dash-line my-5" />
          <p className="flex justify-between text-sm"><span className="text-zinc-400">Total</span><span className="num text-xl font-semibold text-white">{prof.total}</span></p>
          {bonusEvents.length > 0 && (
            <ul className="mt-4 space-y-1.5 border-t border-edge pt-4 text-xs text-zinc-500">
              {bonusEvents.map((e) => <li key={e.id} className="flex justify-between gap-3"><span className="truncate">{e.reason}</span><span className="num shrink-0">{e.points > 0 ? "+" : ""}{e.points} · {fmtDayShort(new Date(e.at).toISOString().slice(0, 10))}</span></li>)}
            </ul>
          )}
        </div>

        <div className="card card-pad">
          <p className="eyebrow mb-1">Milestones</p>
          <h2 className="h-display text-2xl">Milestones achieved</h2>
          <ul className="mt-5 space-y-3">
            {prof.milestones.map((m) => {
              const done = m.achievedAt != null;
              const pct = Math.min(100, Math.round((prof.registrations / m.count) * 100));
              return (
                <li key={m.count} className={`rounded-xl border p-3.5 ${done ? "border-gold/40 bg-gold/[0.06]" : "border-edge"}`}>
                  <div className="flex items-center justify-between">
                    <span className="font-display text-lg font-semibold uppercase tracking-wide text-white">{m.count} registrations</span>
                    <span className={`num text-sm ${done ? "text-gold" : "text-zinc-500"}`}>+{m.bonus} pts</span>
                  </div>
                  {done ? <p className="mt-1 text-xs text-zinc-400">Achieved {fmtDateTimeLong(new Date(m.achievedAt!), d.tz)}</p> : (
                    <><div className="mt-2 h-1.5 overflow-hidden rounded-full bg-asphalt"><div className="h-full rounded-full bg-zinc-500" style={{ width: `${pct}%` }} /></div>
                      <p className="num mt-1 text-xs text-zinc-500">{prof.registrations}/{m.count} · {m.count - prof.registrations} to go</p></>
                  )}
                </li>
              );
            })}
            {prof.milestones.length === 0 && <li className="text-sm text-zinc-500">No milestones are configured.</li>}
          </ul>
        </div>
      </section>

      <section className="card card-pad">
        <p className="eyebrow mb-1">Previous leaderboard positions</p>
        <h2 className="h-display mb-4 text-2xl">Position — last 14 days</h2>
        <RankChart data={rankData} maxRank={prof.totalPartners} />
        {prevPositions.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-2">
            {prevPositions.map((h) => <span key={h.key} className="chip"><span className="num text-white">P{h.rank}</span> end of {fmtDayShort(h.key)}</span>)}
          </div>
        )}
      </section>

      <section className="card overflow-hidden">
        <div className="border-b border-edge p-5 sm:p-6">
          <p className="eyebrow mb-1">Registration history</p>
          <h2 className="h-display text-2xl">Verified registrations</h2>
          <p className="mt-1 text-xs text-zinc-500">Participant names are shortened for privacy. Showing the latest {history.length}.</p>
        </div>
        {history.length === 0 ? <p className="px-6 py-10 text-center text-sm text-zinc-500">No verified registrations yet.</p> : (
          <ul>{history.map((h: any) => (
            <li key={h.id} className="flex items-center justify-between gap-3 border-b border-edge/60 px-5 py-3 text-sm last:border-0 sm:px-6">
              <span className="text-zinc-200">{maskName(h.participant_name)}</span>
              <span className="num text-xs text-zinc-500">{fmtDateTime(h.t, d.tz)}</span>
              <span className="num text-go">+{d.settings.scoring.registration}</span>
            </li>))}</ul>
        )}
      </section>
    </div>
  );
}
