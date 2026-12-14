import Link from "next/link";
import { Data, periodBoard } from "@/lib/leaderboard";
import { addDays, fmtDayLong, fmtWeekRange } from "@/lib/time";
import { ChampionBanner, PeriodCard } from "./Boards";
import { LiveRefresh } from "./LiveRefresh";
import { Delta, PageHeader, PartnerAvatar, PositionBadge } from "./ui";

export function PeriodPage({ d, kind, keyStr }: { d: Data; kind: "daily" | "weekly"; keyStr: string }) {
  const board = periodBoard(d, kind, keyStr);
  const base = kind === "daily" ? "/daily" : "/weekly";
  const step = kind === "daily" ? 1 : 7;
  const rest = board.rows.slice(5);
  const history = Array.from({ length: 7 }, (_, i) => addDays(keyStr, -(i + 1) * step)).map((k) => ({ k, top: periodBoard(d, kind, k).rows[0] ?? null }));
  const prev = periodBoard(d, kind, board.prevKey);
  return (
    <>
      <PageHeader eyebrow={kind === "daily" ? "Daily championship" : "Weekly championship"} title={kind === "daily" ? "Daily Top 5" : "Weekly Top 5"}
        subtitle={kind === "daily" ? "Points earned on the day (midnight to midnight, IST). The board resets automatically each day — previous days stay in the archive." : "Points earned Monday to Sunday. The board resets automatically each week — previous weeks stay in the archive."}>
        {board.isCurrent && <LiveRefresh />}
      </PageHeader>

      <div className="mb-6 flex flex-wrap items-center gap-3">
        <Link href={`${base}?date=${board.prevKey}`} className="btn btn-sm">← Previous</Link>
        <span className="font-display text-xl font-semibold uppercase tracking-wide text-white">{kind === "daily" ? fmtDayLong(keyStr) : fmtWeekRange(keyStr)}</span>
        {board.nextKey ? <Link href={`${base}?date=${board.nextKey}`} className="btn btn-sm">Next →</Link> : <span className="chip !text-go">Current</span>}
        {!board.isCurrent && <Link href={base} className="btn btn-sm btn-ghost">Jump to current</Link>}
        <span className="num ml-auto text-xs text-zinc-500">{board.totals.registrations} verified registrations · {board.totals.points} pts · {board.totals.scoring} partners scoring</span>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <div className="space-y-6">
          <PeriodCard board={board} />
          {rest.length > 0 && (
            <div className="card">
              <p className="eyebrow border-b border-edge px-5 py-3">Also scoring</p>
              <ul>{rest.map((r) => (
                <li key={r.partner.id} className="flex items-center gap-3 border-b border-edge/60 px-5 py-2.5 last:border-0">
                  <PositionBadge n={r.rank} /><PartnerAvatar id={r.partner.id} name={r.partner.name} hasLogo={r.partner.hasLogo} size={28} />
                  <Link href={`/partners/${r.partner.slug}`} className="flex-1 truncate text-sm text-zinc-200 hover:text-white">{r.partner.name}</Link>
                  <span className="num text-xs text-zinc-500">{r.registrations} reg</span><span className="num w-14 text-right font-semibold text-white">{r.points}</span><Delta value={r.delta} />
                </li>))}</ul>
            </div>
          )}
          {kind === "weekly" && <ChampionBanner current={board.rows[0] ?? null} last={prev.rows[0] ?? null} currentKey={keyStr} lastKey={board.prevKey} />}
        </div>

        <aside className="card h-fit">
          <p className="eyebrow border-b border-edge px-5 py-3">{kind === "daily" ? "Previous days · winners" : "Previous weeks · champions"}</p>
          <ul>{history.map(({ k, top }) => (
            <li key={k} className="flex items-center gap-3 border-b border-edge/60 px-5 py-3 last:border-0">
              <Link href={`${base}?date=${k}`} className="w-28 shrink-0 text-xs text-zinc-500 hover:text-zinc-200">{kind === "daily" ? fmtDayLong(k).replace(/ \d{4}$/, "") : fmtWeekRange(k)}</Link>
              {top ? <><span className="flex-1 truncate text-sm text-zinc-200">{top.partner.name}</span><span className="num text-sm text-white">{top.points}</span></> : <span className="text-xs text-zinc-600">No registrations</span>}
            </li>))}</ul>
        </aside>
      </div>
    </>
  );
}
