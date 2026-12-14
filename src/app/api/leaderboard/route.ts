import { json } from "@/lib/api";
import { loadData, overall, overviewStats } from "@/lib/leaderboard";
export const dynamic = "force-dynamic";

// Public, read-only. Contains no participant data.
export async function GET() {
  const d = await loadData();
  const rows = overall(d).map((r) => ({
    position: r.position, change: r.change, name: r.partner.name, slug: r.partner.slug,
    registrations: r.registrations, points: r.points, weekRegistrations: r.weekRegs, weekGrowthPct: r.weekGrowthPct, onTrack: r.onTrack,
  }));
  return json({ generatedAt: new Date(d.now).toISOString(), timezone: d.tz, stats: overviewStats(d), leaderboard: rows }, { headers: { "Cache-Control": "no-store" } });
}
