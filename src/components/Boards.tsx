import Link from "next/link";
import { PeriodBoard } from "@/lib/leaderboard";
import { fmtDayLong, fmtWeekRange } from "@/lib/time";
import { Delta, EmptyState, PartnerAvatar, PositionBadge } from "./ui";
import { Flag } from "./Brand";

export function PeriodCard({ board, limit = 5, linkTo }: { board: PeriodBoard; limit?: number; linkTo?: string }) {
  const rows = board.rows.slice(0, limit);
  const daily = board.kind === "daily";
  return (
    <section className="card overflow-hidden" aria-label={daily ? "Daily top 5" : "Weekly top 5"}>
      <div className="flex items-center justify-between border-b border-edge px-5 py-4">
        <div>
          <p className="eyebrow !text-[12px]">{daily ? fmtDayLong(board.key) : `Week ${fmtWeekRange(board.key)}`}{board.isCurrent && <span className="ml-2 text-go">● live</span>}</p>
          <h3 className="h-display mt-1 text-2xl">{daily ? "Daily Top 5" : "Weekly Top 5"}</h3>
        </div>
        {linkTo && <Link href={linkTo} className="btn btn-sm">Full board →</Link>}
      </div>
      {rows.length === 0 ? (
        <p className="px-5 py-12 text-center text-sm text-zinc-500">No verified registrations {daily ? "today" : "this week"} yet. The grid is open.</p>
      ) : (
        <ol>
          {rows.map((r) => (
            <li key={r.partner.id} className={`flex items-center gap-3 border-b border-edge/60 px-5 py-3 last:border-0 ${r.rank === 1 ? "bg-gold/[0.05]" : ""}`}>
              <PositionBadge n={r.rank} />
              <PartnerAvatar id={r.partner.id} name={r.partner.name} hasLogo={r.partner.hasLogo} size={34} />
              <div className="min-w-0 flex-1">
                <Link href={`/partners/${r.partner.slug}`} className="block truncate font-medium text-zinc-100 hover:text-white">{r.partner.name}</Link>
                <p className="num text-xs text-zinc-500">{r.registrations} registration{r.registrations === 1 ? "" : "s"}</p>
              </div>
              <div className="text-right">
                <p className="num text-lg font-semibold text-white">{r.points}<span className="ml-1 text-[11px] font-normal text-zinc-500">pts</span></p>
                <Delta value={r.isNew && r.prevPoints === 0 ? null : r.delta} />
              </div>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

export function ChampionBanner({ current, last, currentKey, lastKey }: {
  current: PeriodBoard["rows"][number] | null; last: PeriodBoard["rows"][number] | null; currentKey: string; lastKey: string;
}) {
  const lead = current ?? null;
  return (
    <section className="card relative overflow-hidden" aria-label="Weekly champion">
      <div className="pointer-events-none absolute -right-10 -top-10 h-56 w-56 rounded-full bg-gold/10 blur-3xl" />
      <div className="chequer absolute right-0 top-0 h-full !w-24 opacity-[.07] [mask-image:none]" style={{ height: "100%" }} />
      <div className="relative p-6">
        <p className="eyebrow flex items-center gap-2 !text-gold"><Flag kind="chequered" />Weekly champion · {fmtWeekRange(currentKey)}</p>
        {lead ? (
          <div className="mt-4 flex flex-wrap items-center gap-5">
            <PartnerAvatar id={lead.partner.id} name={lead.partner.name} hasLogo={lead.partner.hasLogo} size={68} />
            <div className="min-w-0 flex-1">
              <Link href={`/partners/${lead.partner.slug}`} className="h-display block truncate text-4xl hover:underline">{lead.partner.name}</Link>
              <p className="mt-1.5 text-sm text-zinc-400"><span className="chip !border-go/30 !text-go mr-2">Leading this week</span>
                <span className="num">{lead.points}</span> pts · <span className="num">{lead.registrations}</span> verified registration{lead.registrations === 1 ? "" : "s"}</p>
            </div>
          </div>
        ) : (
          <p className="mt-4 text-sm text-zinc-500">No verified registrations this week yet — the championship lead is up for grabs.</p>
        )}
        {last && (
          <>
            <div className="dash-line my-5" />
            <p className="text-sm text-zinc-500">Previous champion ({fmtWeekRange(lastKey)}):{" "}
              <Link href={`/partners/${last.partner.slug}`} className="font-medium text-zinc-200 hover:underline">{last.partner.name}</Link> — <span className="num">{last.points}</span> pts</p>
          </>
        )}
      </div>
    </section>
  );
}
