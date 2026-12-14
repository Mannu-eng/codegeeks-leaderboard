import type { Metadata } from "next";
import Link from "next/link";
import { loadData, overall } from "@/lib/leaderboard";
import { LeaderboardTable } from "@/components/LeaderboardTable";
import { LiveRefresh } from "@/components/LiveRefresh";
import { PageHeader } from "@/components/ui";
import { toTableRows } from "@/lib/present";

export const metadata: Metadata = { title: "Overall Leaderboard" };

export default async function LeaderboardPage() {
  const d = await loadData();
  const rows = overall(d);
  return (
    <>
      <PageHeader eyebrow="Overall standings" title="Overall leaderboard" subtitle="Ranked by championship points. Arrows show movement since the start of today; weekly growth compares verified registrations with last week.">
        <LiveRefresh />
      </PageHeader>
      <LeaderboardTable rows={toTableRows(rows)} />
      <p className="mt-4 text-xs text-zinc-600">Status: <b className="text-go">On track</b> = a verified registration in the last 7 days · <b className="text-zinc-400">Pit stop</b> = none. <Link href="/#points" className="underline">How points work</Link></p>
    </>
  );
}
