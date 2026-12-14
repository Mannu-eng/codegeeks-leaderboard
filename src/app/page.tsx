import Link from "next/link";
import { loadData, overall, overviewStats, periodBoard, weeklyChampion } from "@/lib/leaderboard";
import { LeaderboardTable } from "@/components/LeaderboardTable";
import { ChampionBanner, PeriodCard } from "@/components/Boards";
import { PointsSystem } from "@/components/PointsSystem";
import { LiveRefresh } from "@/components/LiveRefresh";
import { EmptyState, PartnerAvatar, SectionTitle, StatCard } from "@/components/ui";
import { Flag } from "@/components/Brand";
import { toTableRows } from "@/lib/present";

export default async function Home() {
  const d = await loadData();
  const rows = overall(d);
  const stats = overviewStats(d);
  const daily = periodBoard(d, "daily", d.today);
  const weekly = periodBoard(d, "weekly", d.thisWeek);
  const champ = weeklyChampion(d);
  const leader = rows[0] && rows[0].points > 0 ? rows[0] : null;
  const gap = leader && rows[1] ? leader.points - rows[1].points : null;
  const hasSample = d.partners.some((p) => p.isSample);

  return (
    <div className="space-y-14">
      {hasSample && (
        <div className="rounded-xl border border-brand/30 bg-brand/10 px-4 py-3 text-sm text-brand-soft">
          <strong className="font-semibold">Sample data.</strong> These partners and registrations are placeholders for testing — administrators can remove them from Admin → Settings.
        </div>
      )}

      {/* Hero */}
      <section className="grid items-end gap-8 lg:grid-cols-[1.35fr_1fr]">
        <div>
          <p className="eyebrow mb-4 flex items-center gap-2"><Flag kind="chequered" />Official championship standings</p>
          <h1 className="h-display text-[44px] sm:text-6xl lg:text-7xl">
            <span className="text-brand-soft">CodeGeeks</span><br />Community Partner<br />Leaderboard
          </h1>
          <p className="mt-5 max-w-xl font-display text-xl italic tracking-wide text-zinc-300 sm:text-2xl">“Every Registration Counts. Every Point Matters.”</p>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link href="/leaderboard" className="btn btn-primary">View full standings</Link>
            <Link href="/daily" className="btn">Daily Top 5</Link>
            <Link href="/weekly" className="btn">Weekly Top 5</Link>
          </div>
          <div className="mt-7"><LiveRefresh /></div>
        </div>

        <div className="card relative overflow-hidden p-6 shadow-glow">
          <div className="pointer-events-none absolute -right-16 -top-16 h-52 w-52 rounded-full bg-brand/20 blur-3xl" />
          <p className="eyebrow !text-brand-soft">Championship leader</p>
          {leader ? (
            <>
              <div className="mt-4 flex items-center gap-4">
                <PartnerAvatar id={leader.partner.id} name={leader.partner.name} hasLogo={leader.partner.hasLogo} size={60} />
                <div className="min-w-0">
                  <Link href={`/partners/${leader.partner.slug}`} className="h-display block truncate text-3xl hover:underline">{leader.partner.name}</Link>
                  <p className="num mt-1 text-sm text-zinc-400">P1 · {leader.registrations} registrations</p>
                </div>
              </div>
              <div className="track-line my-5" />
              <div className="grid grid-cols-2 gap-4">
                <div><p className="eyebrow !text-[11px]">Points</p><p className="num text-4xl font-semibold text-white">{leader.points}</p></div>
                <div><p className="eyebrow !text-[11px]">Gap to P2</p><p className="num text-4xl font-semibold text-white">{gap != null ? `+${gap}` : "—"}</p></div>
              </div>
            </>
          ) : (
            <p className="mt-4 text-sm text-zinc-400">The lights are still on red. The first verified registration will put a partner on pole.</p>
          )}
        </div>
      </section>

      <div className="chequer -mt-4" />

      {/* Pit board */}
      <section aria-label="Overview statistics">
        <p className="eyebrow mb-3 flex items-center gap-2"><span className="live-dot" />Pit board</p>
        <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-5">
          <StatCard label="Community Partners" value={stats.partners} hint="registered on the grid" />
          <StatCard label="Verified Registrations" value={stats.registrations.toLocaleString("en-IN")} hint="only verified count" />
          <StatCard label="Championship Points" value={stats.points.toLocaleString("en-IN")} hint="across all partners" />
          <StatCard label="Active Partners" value={stats.activePartners} hint="registered in last 7 days" />
          <div className="col-span-2 lg:col-span-1">
            <StatCard label="Top Performing Partner" accent>
              {stats.top ? (
                <Link href={`/partners/${stats.top.slug}`} className="mt-2 flex items-center gap-2.5">
                  <PartnerAvatar id={stats.top.id} name={stats.top.name} hasLogo={stats.top.hasLogo} size={30} />
                  <span className="min-w-0"><span className="block truncate font-display text-xl font-bold uppercase leading-tight text-white">{stats.top.name}</span>
                    <span className="num text-xs text-zinc-500">{stats.top.points} pts</span></span>
                </Link>
              ) : <p className="mt-2 text-sm text-zinc-500">Awaiting first points</p>}
            </StatCard>
          </div>
        </div>
      </section>

      {/* Standings preview */}
      <section>
        <SectionTitle eyebrow="Drivers’ standings · reimagined" title="Overall leaderboard" action={<Link href="/leaderboard" className="btn btn-sm">All {rows.length} partners →</Link>} />
        {rows.length === 0 ? (
          <EmptyState title="The grid is empty" body="No community partners have been added yet. Administrators can add partners from the admin dashboard." action={<Link className="btn btn-primary" href="/admin">Open admin</Link>} />
        ) : (
          <LeaderboardTable rows={toTableRows(rows.slice(0, 10))} compact />
        )}
      </section>

      {/* Daily / weekly */}
      <section className="grid gap-6 lg:grid-cols-2">
        <PeriodCard board={daily} linkTo="/daily" />
        <PeriodCard board={weekly} linkTo="/weekly" />
      </section>
      <ChampionBanner {...champ} current={champ.current} last={champ.last} />

      <div id="points"><PointsSystem scoring={d.settings.scoring} /></div>
    </div>
  );
}
