import type { Metadata } from "next";
import { analytics, loadData } from "@/lib/leaderboard";
import { fmtDayShort } from "@/lib/time";
import { PageHeader, StatCard } from "@/components/ui";
import { CompareBars, Donut, TrendChart } from "@/components/Charts";
import { LiveRefresh } from "@/components/LiveRefresh";
export const metadata: Metadata = { title: "Analytics" };

const KIND: Record<string, string> = { registration: "Verified registrations", milestone: "Milestone bonuses", campaign: "Campaigns", bonus: "Bonuses", adjustment: "Adjustments" };

function Panel({ eyebrow, title, children, note }: { eyebrow: string; title: string; children: React.ReactNode; note?: string }) {
  return (
    <section className="card card-pad">
      <p className="eyebrow mb-1">{eyebrow}</p>
      <h2 className="h-display mb-4 text-2xl">{title}</h2>
      {children}
      {note && <p className="mt-3 text-xs text-zinc-600">{note}</p>}
    </section>
  );
}

export default async function Analytics() {
  const d = await loadData();
  const a = analytics(d);
  const daily = a.daily.map((x) => ({ ...x, label: fmtDayShort(x.key) }));
  const weekly = a.weekly.map((x) => ({ ...x, label: fmtDayShort(x.key) }));
  const perf = a.perf.map((x) => ({ ...x, label: fmtDayShort(x.key) }));
  const sum = (arr: { registrations: number }[], n: number) => arr.slice(-n).reduce((s, x) => s + x.registrations, 0);
  const best = [...daily].sort((x, y) => y.registrations - x.registrations)[0];
  const empty = a.totalPartners === 0;

  return (
    <>
      <PageHeader eyebrow="Performance" title="Analytics" subtitle="Registration momentum, partner comparisons and where the points come from. All figures are verified registrations only."><LiveRefresh /></PageHeader>
      {empty ? <div className="card px-6 py-14 text-center text-sm text-zinc-500">No data yet — charts appear once partners and verified registrations exist.</div> : (
        <div className="space-y-6">
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <StatCard label="Last 7 days" value={sum(daily, 7)} hint="verified registrations" />
            <StatCard label="Last 30 days" value={sum(daily, 30)} hint="verified registrations" />
            <StatCard label="Best day (30d)" value={best && best.registrations > 0 ? best.registrations : "—"} hint={best && best.registrations > 0 ? fmtDayShort(best.key) : undefined} />
            <StatCard label="Avg / day (30d)" value={(sum(daily, 30) / 30).toFixed(1)} hint="verified registrations" />
          </div>
          <div className="grid gap-6 lg:grid-cols-2">
            <Panel eyebrow="Daily trend" title="Registrations per day · 30 days"><TrendChart data={daily} kind="area" series={[{ key: "registrations", name: "Registrations" }]} /></Panel>
            <Panel eyebrow="Weekly trend" title="Registrations per week · 12 weeks"><TrendChart data={weekly} kind="area" series={[{ key: "registrations", name: "Registrations" }]} /></Panel>
          </div>
          <Panel eyebrow="Growth" title="Cumulative verified registrations"><TrendChart data={daily} kind="line" series={[{ key: "cumulative", name: "Total registrations" }]} height={240} /></Panel>
          <div className="grid gap-6 lg:grid-cols-2">
            <Panel eyebrow="Comparison" title="Registrations by partner" note={a.comparison.length > 12 ? "Top 12 partners shown." : undefined}>
              <CompareBars data={a.comparison.slice(0, 12)} valueKey="registrations" name="Registrations" />
            </Panel>
            <Panel eyebrow="Top performers" title="Championship points by partner" note={a.comparison.length > 12 ? "Top 12 partners shown." : undefined}>
              <CompareBars data={a.comparison.slice(0, 12)} valueKey="points" name="Points" />
            </Panel>
          </div>
          <div className="grid gap-6 lg:grid-cols-[1fr_1.4fr]">
            <Panel eyebrow="Points distribution" title="Where points come from"><Donut data={Object.entries(a.kinds).map(([k, v]) => ({ name: KIND[k], value: v }))} /></Panel>
            <Panel eyebrow="Performance history" title="Weekly points · top 5 partners" note="Weekly points earned by today’s five leading partners over the last 8 weeks.">
              <TrendChart data={perf} kind="line" series={a.top5.map((n) => ({ key: n, name: n }))} height={290} />
            </Panel>
          </div>
        </div>
      )}
    </>
  );
}
