import { adminPartners } from "@/lib/admin-data";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { PartnersManager } from "@/components/admin/PartnersManager";
export default async function Page() {
  return (<><AdminHeader title="Community partners" subtitle="Add partners, edit contact details and upload logos. Set a partner to inactive to hide it from public boards without losing its history." /><PartnersManager partners={await adminPartners()} /></>);
}
