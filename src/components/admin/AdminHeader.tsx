import { ReactNode } from "react";
export function AdminHeader({ title, subtitle, children }: { title: string; subtitle?: string; children?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div><p className="eyebrow mb-1">Admin dashboard</p><h1 className="h-display text-3xl sm:text-4xl">{title}</h1>{subtitle && <p className="mt-1.5 max-w-2xl text-sm text-zinc-500">{subtitle}</p>}</div>
      {children}
    </div>
  );
}
