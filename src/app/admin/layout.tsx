import type { Metadata } from "next";
import { getSession } from "@/lib/auth";
import { AdminNav } from "@/components/admin/AdminNav";
export const metadata: Metadata = { title: "Admin", robots: { index: false } };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const s = await getSession();
  if (!s) return <>{children}</>; // login page renders without chrome (middleware blocks everything else)
  return (<><AdminNav email={s.email} />{children}</>);
}
