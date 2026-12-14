import { query } from "@/lib/db";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { SettingsPanel } from "@/components/admin/SettingsPanel";
export default async function Page() {
  const admins = await query<any>("select email, name from admin_users order by id");
  const [{ n }] = await query<any>("select count(*)::int as n from partners where is_sample");
  return (<><AdminHeader title="Settings" subtitle="Editor access, password and sample data. Announcement settings live in the Announcement Centre." /><SettingsPanel admins={admins} sampleCount={n} /></>);
}
