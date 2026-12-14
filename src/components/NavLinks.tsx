"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/", label: "Championship" },
  { href: "/leaderboard", label: "Standings" },
  { href: "/daily", label: "Daily Top 5" },
  { href: "/weekly", label: "Weekly Top 5" },
  { href: "/partners", label: "Partners" },
  { href: "/analytics", label: "Analytics" },
  { href: "/announcements", label: "Announcements" },
];

export function NavLinks() {
  const path = usePathname();
  return (
    <nav aria-label="Primary" className="-mx-4 flex gap-1 overflow-x-auto px-4 pb-2 sm:mx-0 sm:px-0 lg:pb-0 [scrollbar-width:none]">
      {LINKS.map((l) => {
        const active = l.href === "/" ? path === "/" : path.startsWith(l.href);
        return (
          <Link key={l.href} href={l.href} aria-current={active ? "page" : undefined}
            className={`relative whitespace-nowrap rounded-md px-3 py-2 font-display text-[15px] font-semibold uppercase tracking-[0.12em] transition ${active ? "text-white" : "text-zinc-500 hover:text-zinc-200"}`}>
            {l.label}
            {active && <span className="absolute inset-x-3 -bottom-px h-[2px] rounded bg-apex" />}
          </Link>
        );
      })}
    </nav>
  );
}
