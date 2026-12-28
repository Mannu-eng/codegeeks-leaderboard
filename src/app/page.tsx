import { loadData, overall } from "@/lib/leaderboard";
import { PartnerBoard } from "@/components/PartnerBoard";

export default async function Home() {
  const data = await loadData();
  // Use ledger amounts so a scoring change never revalues historic points.
  const totals = new Map<number, Record<string, number>>();
  for (const event of data.events) {
    if (event.at < 0) continue;
    const row = totals.get(event.partnerId) ?? {};
    row[event.kind] = (row[event.kind] ?? 0) + event.points;
    totals.set(event.partnerId, row);
  }
  const rows = overall(data).map(({ partner, position, registrations, points }) => ({
    position, registrations, points, name: partner.name, slug: partner.slug,
    breakdown: totals.get(partner.id) ?? {},
  }));
  return <PartnerBoard rows={rows} scoring={data.settings.scoring}
    sample={data.active.some(p => p.isSample)} />;
}
