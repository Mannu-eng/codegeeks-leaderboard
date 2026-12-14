"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { Delta, PartnerAvatar, PositionBadge, StatusPill } from "./ui";

export interface TableRow {
  id: number; slug: string; name: string; hasLogo: boolean; position: number; change: number | null;
  registrations: number; points: number; weekRegs: number; weekDelta: number; weekGrowthPct: number | null; onTrack: boolean;
}
type SortKey = "points" | "registrations" | "week" | "name";

const medal = (n: number) =>
  n === 1 ? "border-l-gold bg-gradient-to-r from-gold/[0.07] to-transparent" :
  n === 2 ? "border-l-silver bg-gradient-to-r from-silver/[0.06] to-transparent" :
  n === 3 ? "border-l-bronze bg-gradient-to-r from-bronze/[0.07] to-transparent" : "border-l-transparent";

export function LeaderboardTable({ rows, compact = false, pageSize = 15 }: { rows: TableRow[]; compact?: boolean; pageSize?: number }) {
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<"all" | "on" | "pit">("all");
  const [sort, setSort] = useState<SortKey>("points");
  const [page, setPage] = useState(1);

  const view = useMemo(() => {
    if (compact) return rows;
    let r = rows.filter((x) => x.name.toLowerCase().includes(q.trim().toLowerCase()));
    if (filter !== "all") r = r.filter((x) => (filter === "on") === x.onTrack);
    const cmp: Record<SortKey, (a: TableRow, b: TableRow) => number> = {
      points: (a, b) => a.position - b.position,
      registrations: (a, b) => b.registrations - a.registrations || a.position - b.position,
      week: (a, b) => b.weekRegs - a.weekRegs || b.weekDelta - a.weekDelta || a.position - b.position,
      name: (a, b) => a.name.localeCompare(b.name),
    };
    return [...r].sort(cmp[sort]);
  }, [rows, q, filter, sort, compact]);

  const pages = Math.max(1, Math.ceil(view.length / pageSize));
  const cur = Math.min(page, pages);
  const shown = compact ? view : view.slice((cur - 1) * pageSize, cur * pageSize);

  return (
    <div className="card overflow-hidden">
      {!compact && (
        <div className="flex flex-col gap-3 border-b border-edge p-4 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <svg className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-zinc-600" width="15" height="15" viewBox="0 0 20 20" fill="none"><circle cx="9" cy="9" r="6" stroke="currentColor" strokeWidth="2" /><path d="m14 14 4 4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
            <input className="input pl-9" placeholder="Search community partners…" aria-label="Search community partners" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} />
          </div>
          <select className="input sm:w-40" aria-label="Filter by status" value={filter} onChange={(e) => { setFilter(e.target.value as any); setPage(1); }}>
            <option value="all">All statuses</option>
            <option value="on">On track</option>
            <option value="pit">Pit stop</option>
          </select>
          <select className="input sm:w-52" aria-label="Sort by" value={sort} onChange={(e) => { setSort(e.target.value as SortKey); setPage(1); }}>
            <option value="points">Sort: Championship points</option>
            <option value="registrations">Sort: Registrations</option>
            <option value="week">Sort: Weekly performance</option>
            <option value="name">Sort: Name (A–Z)</option>
          </select>
        </div>
      )}
      <div className="overflow-x-auto">
        <table className="w-full min-w-[520px] border-collapse">
          <thead className="border-b border-edge bg-asphalt/60">
            <tr>
              <th className="th w-24">Pos</th>
              <th className="th">Community Partner</th>
              <th className="th text-right">Registrations</th>
              <th className="th text-right">Points</th>
              <th className="th hidden text-right md:table-cell">Weekly Growth</th>
              <th className="th hidden text-right lg:table-cell">Status</th>
            </tr>
          </thead>
          <tbody>
            {shown.map((r) => (
              <motion.tr key={r.id} layout="position" transition={{ type: "spring", stiffness: 420, damping: 38 }}
                className={`group border-b border-edge/60 border-l-[3px] transition-colors last:border-b-0 hover:bg-white/[0.025] ${medal(r.position)}`}>
                <td className="td">
                  <div className="flex items-center gap-2.5">
                    <PositionBadge n={r.position} />
                    <span className="w-9"><Delta value={r.change} /></span>
                  </div>
                </td>
                <td className="td">
                  <Link href={`/partners/${r.slug}`} className="flex items-center gap-3">
                    <PartnerAvatar id={r.id} name={r.name} hasLogo={r.hasLogo} />
                    <span className="font-medium text-zinc-100 group-hover:text-white group-hover:underline decoration-brand/60 underline-offset-4">{r.name}</span>
                  </Link>
                </td>
                <td className="td num text-right text-zinc-300">{r.registrations}</td>
                <td className="td num text-right text-lg font-semibold text-white">{r.points}</td>
                <td className="td hidden text-right md:table-cell">
                  <div className="flex flex-col items-end">
                    <Delta value={r.weekDelta} suffix=" vs last wk" />
                    <span className="num text-[11px] text-zinc-600">{r.weekRegs} this week{r.weekGrowthPct != null ? ` · ${r.weekGrowthPct > 0 ? "+" : ""}${r.weekGrowthPct}%` : ""}</span>
                  </div>
                </td>
                <td className="td hidden text-right lg:table-cell"><StatusPill onTrack={r.onTrack} /></td>
              </motion.tr>
            ))}
            {shown.length === 0 && (
              <tr><td colSpan={6} className="px-4 py-14 text-center text-sm text-zinc-500">{rows.length === 0 ? "No community partners on the grid yet." : "No partners match your search or filter."}</td></tr>
            )}
          </tbody>
        </table>
      </div>
      {!compact && view.length > pageSize && (
        <div className="flex items-center justify-between border-t border-edge px-4 py-3 text-sm text-zinc-500">
          <span className="num">{(cur - 1) * pageSize + 1}–{Math.min(cur * pageSize, view.length)} of {view.length}</span>
          <div className="flex gap-2">
            <button className="btn btn-sm" disabled={cur <= 1} onClick={() => setPage(cur - 1)}>← Prev</button>
            <span className="num grid place-items-center px-2">{cur}/{pages}</span>
            <button className="btn btn-sm" disabled={cur >= pages} onClick={() => setPage(cur + 1)}>Next →</button>
          </div>
        </div>
      )}
    </div>
  );
}
