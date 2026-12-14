import { adminPartners, adminRegistrations } from "@/lib/admin-data";
import { getSettings } from "@/lib/settings";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { RegistrationForm, RegistrationTable } from "@/components/admin/Registrations";
export default async function Page() {
  const s = await getSettings();
  const partners = (await adminPartners()).filter((p) => p.status === "active");
  const { rows, fmt } = await adminRegistrations(s.general.timezone);
  return (
    <>
      <AdminHeader title="Registrations" subtitle="Only verified registrations score. A participant e-mail or phone can be registered once across all partners. Deleting requires a reason and is audit-logged."><a className="btn btn-sm" href="/api/admin/export?type=registrations">↓ Export CSV</a></AdminHeader>
      <div className="space-y-8"><RegistrationForm partners={partners.map((p) => ({ id: p.id, name: p.name }))} /><RegistrationTable rows={rows} fmt={fmt} /></div>
    </>
  );
}
