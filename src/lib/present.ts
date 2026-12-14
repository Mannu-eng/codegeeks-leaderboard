import type { OverallRow } from "./leaderboard";
import type { TableRow } from "@/components/LeaderboardTable";

export function toTableRows(rows: OverallRow[]): TableRow[] {
  return rows.map((r) => ({
    id: r.partner.id, slug: r.partner.slug, name: r.partner.name, hasLogo: r.partner.hasLogo, position: r.position, change: r.change,
    registrations: r.registrations, points: r.points, weekRegs: r.weekRegs, weekDelta: r.weekDelta, weekGrowthPct: r.weekGrowthPct, onTrack: r.onTrack,
  }));
}
