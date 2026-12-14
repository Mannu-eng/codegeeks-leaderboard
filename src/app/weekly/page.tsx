import type { Metadata } from "next";
import { loadData } from "@/lib/leaderboard";
import { PeriodPage } from "@/components/PeriodPage";
import { isValidKey, weekStartKey } from "@/lib/time";
export const metadata: Metadata = { title: "Weekly Top 5" };
export default async function Weekly({ searchParams }: { searchParams: Promise<{ date?: string }> }) {
  const { date } = await searchParams;
  const d = await loadData();
  const key = isValidKey(date) ? weekStartKey(date) : d.thisWeek;
  return <PeriodPage d={d} kind="weekly" keyStr={key <= d.thisWeek ? key : d.thisWeek} />;
}
