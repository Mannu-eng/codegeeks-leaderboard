"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";

const ITEMS = [
  { href: "/admin", label: "Overview" },
  { href: "/admin/partners", label: "Partners" },
  { href: "/admin/registrations", label: "Registrations" },
  { href: "/admin/points", label: "Points" },
  { href: "/admin/scoring", label: "Scoring" },
  { href: "/announcements", label: "Announcements" },
  { href: "/admin/audit", label: "Audit log" },
  { href: "/admin/settings", label: "Settings" },
];

export function AdminNav({ email }: { email: string }) {
  const path = usePathname();
  const router = useRouter();
  async function logout() { await fetch("/api/auth/logout", { method: "POST" }); router.push("/admin/login"); router.refresh(); }
  return (
    <div className="mb-8 flex flex-wrap items-center gap-2 border-b border-edge pb-4">
      <div className="flex flex-1 gap-1 overflow-x-auto [scrollbar-width:none]">
        {ITEMS.map((i) => {
          const active = i.href === "/admin" ? path === "/admin" : path.startsWith(i.href);
          return <Link key={i.href} href={i.href} className={`btn btn-sm whitespace-nowrap ${active ? "!border-brand !bg-brand/15 !text-white" : "btn-ghost !text-zinc-400"}`}>{i.label}</Link>;
        })}
      </div>
      <span className="hidden text-xs text-zinc-600 sm:inline">{email}</span>
      <button onClick={logout} className="btn btn-sm">Sign out</button>
    </div>
  );
}
