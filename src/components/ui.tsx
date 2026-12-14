import Link from "next/link";
import { ReactNode } from "react";
import { Flag } from "./Brand";

export function logoUrl(id: number) { return `/api/partners/${id}/logo`; }

const HUES = [214, 262, 190, 24, 340, 150, 48, 290];
export function PartnerAvatar({ id, name, hasLogo, size = 36 }: { id: number; name: string; hasLogo: boolean; size?: number }) {
  const initials = name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join("");
  const hue = HUES[id % HUES.length];
  const style = { width: size, height: size, fontSize: Math.round(size * 0.36) };
  if (hasLogo)
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={logoUrl(id)} alt="" width={size} height={size} style={style} className="shrink-0 rounded-lg border border-edge bg-white/95 object-contain p-0.5" loading="lazy" />
    );
  return (
    <span style={{ ...style, background: `hsl(${hue} 35% 18%)`, color: `hsl(${hue} 70% 78%)`, borderColor: `hsl(${hue} 30% 28%)` }}
      className="inline-grid shrink-0 place-items-center rounded-lg border font-display font-bold tracking-wide" aria-hidden>
      {initials}
    </span>
  );
}

export function PositionBadge({ n, size = "md" }: { n: number; size?: "md" | "lg" }) {
  const tone = n === 1 ? "text-gold border-gold/60 bg-gold/10" : n === 2 ? "text-silver border-silver/50 bg-silver/10" : n === 3 ? "text-bronze border-bronze/60 bg-bronze/10" : "text-zinc-400 border-edge bg-panel";
  const dims = size === "lg" ? "h-11 w-11 text-2xl" : "h-8 w-8 text-lg";
  return <span className={`inline-grid ${dims} place-items-center rounded-md border font-display font-bold leading-none ${tone}`}>{n}</span>;
}

export function Delta({ value, suffix = "", invertNew }: { value: number | null; suffix?: string; invertNew?: boolean }) {
  if (value == null) return <span className="chip !border-brand/40 !text-brand-soft">New</span>;
  if (value === 0) return <span className="num text-xs text-zinc-500">— 0{suffix}</span>;
  const up = value > 0;
  return (
    <span className={`num inline-flex items-center gap-1 text-xs font-semibold ${up ? "text-go" : "text-apex-soft"}`}>
      <svg width="9" height="9" viewBox="0 0 10 10" aria-hidden className={up ? "" : "rotate-180"}><path d="M5 1 9.5 8.5h-9z" fill="currentColor" /></svg>
      {up ? "+" : "−"}{Math.abs(value)}{suffix}
    </span>
  );
}

export function StatusPill({ onTrack }: { onTrack: boolean }) {
  return onTrack ? (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-go/30 bg-go/10 px-2.5 py-0.5 font-display text-[12px] font-semibold uppercase tracking-wider text-go"><Flag kind="green" />On track</span>
  ) : (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-edge bg-panel px-2.5 py-0.5 font-display text-[12px] font-semibold uppercase tracking-wider text-zinc-400"><Flag kind="yellow" />Pit stop</span>
  );
}

export function SectionTitle({ eyebrow, title, action, flag }: { eyebrow?: string; title: string; action?: ReactNode; flag?: boolean }) {
  return (
    <div className="mb-4 flex items-end justify-between gap-4">
      <div>
        {eyebrow && <p className="eyebrow mb-1.5 flex items-center gap-2">{flag && <Flag kind="chequered" />}{eyebrow}</p>}
        <h2 className="h-display text-3xl sm:text-4xl">{title}</h2>
      </div>
      {action}
    </div>
  );
}

export function StatCard({ label, value, hint, children, accent }: { label: string; value?: ReactNode; hint?: string; children?: ReactNode; accent?: boolean }) {
  return (
    <div className={`card relative overflow-hidden p-4 sm:p-5 ${accent ? "shadow-glow" : ""}`}>
      <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-brand/70 via-white/10 to-transparent" />
      <p className="eyebrow !text-[12px]">{label}</p>
      {value != null && <p className="num mt-2 text-3xl font-semibold tracking-tight text-white sm:text-[34px]">{value}</p>}
      {children}
      {hint && <p className="mt-1.5 text-xs text-zinc-500">{hint}</p>}
    </div>
  );
}

export function EmptyState({ title, body, action }: { title: string; body?: string; action?: ReactNode }) {
  return (
    <div className="card flex flex-col items-center gap-3 px-6 py-14 text-center">
      <Flag kind="chequered" className="h-7 w-7 opacity-70" />
      <p className="font-display text-2xl font-semibold uppercase tracking-wide text-white">{title}</p>
      {body && <p className="max-w-md text-sm text-zinc-500">{body}</p>}
      {action}
    </div>
  );
}

export function PageHeader({ eyebrow, title, subtitle, children }: { eyebrow: string; title: string; subtitle?: string; children?: ReactNode }) {
  return (
    <header className="mb-8">
      <p className="eyebrow mb-2 flex items-center gap-2"><Flag kind="chequered" />{eyebrow}</p>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="h-display text-4xl sm:text-5xl">{title}</h1>
          {subtitle && <p className="mt-2 max-w-2xl text-sm text-zinc-400">{subtitle}</p>}
        </div>
        {children}
      </div>
      <div className="track-line mt-6" />
    </header>
  );
}

export function PillLink({ href, children, active }: { href: string; children: ReactNode; active?: boolean }) {
  return <Link href={href} className={`btn btn-sm ${active ? "!border-brand !text-white" : ""}`}>{children}</Link>;
}
