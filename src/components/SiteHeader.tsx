import Link from "next/link";
import { Wordmark } from "./Brand";
import { NavLinks } from "./NavLinks";
import { getSession } from "@/lib/auth";

export async function SiteHeader() {
  const session = await getSession().catch(() => null);
  return (
    <header className="sticky top-0 z-40 border-b border-edge/80 bg-ink/80 backdrop-blur-xl">
      <div className="kerb !h-[3px] !rounded-none opacity-60" />
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-6 px-4 pt-3 sm:px-6 lg:flex-nowrap lg:py-2">
        <Link href="/" aria-label="CodeGeeks — home"><Wordmark /></Link>
        <div className="order-3 w-full lg:order-2 lg:w-auto"><NavLinks /></div>
        <div className="order-2 flex items-center gap-2 lg:order-3">
          {session ? (
            <Link href="/admin" className="btn btn-sm !border-brand/50"><span className="live-dot" />Admin</Link>
          ) : (
            <Link href="/admin/login" className="btn btn-sm btn-ghost !text-zinc-400">Admin sign-in</Link>
          )}
        </div>
      </div>
    </header>
  );
}
