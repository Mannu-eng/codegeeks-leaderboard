import { getSettings } from "@/lib/settings";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { ScoringForm } from "@/components/admin/ScoringForm";
export default async function Page() {
  return (<><AdminHeader title="Scoring system" subtitle="Configure how many points each action is worth." /><ScoringForm initial={(await getSettings()).scoring} /></>);
}
