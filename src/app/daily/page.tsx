import type { Metadata } from "next";
import { loadData } from "@/lib/leaderboard";
import { PeriodPage } from "@/components/PeriodPage";
import { isValidKey } from "@/lib/time";
export const metadata: Metadata = { title: "Daily Top 5" };
export default async function Daily({ searchParams }: { searchParams: Promise<{ date?: string }> }) {
  const { date } = await searchParams;
  const d = await loadData();
  const key = isValidKey(date) && date <= d.today ? date : d.today;
  return <PeriodPage d={d} kind="daily" keyStr={key} />;
}
