import type { Metadata } from "next";
import Link from "next/link";
import { loadData, overall } from "@/lib/leaderboard";
import { EmptyState, PageHeader, PartnerAvatar, PositionBadge, StatusPill } from "@/components/ui";
export const metadata: Metadata = { title: "Community Partners" };

export default async function Partners() {
  const d = await loadData();
  const rows = overall(d);
  return (
    <>
      <PageHeader eyebrow="The grid" title="Community partners" subtitle="Every community partner competing in the championship. Open a profile for registration history, milestones and position trend." />
      {rows.length === 0 ? <EmptyState title="No partners yet" body="Partners added by administrators will appear here." /> : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {rows.map((r) => (
            <Link key={r.partner.id} href={`/partners/${r.partner.slug}`} className="card group relative overflow-hidden p-5 transition hover:border-brand/60 hover:shadow-glow">
              <div className="flex items-start justify-between">
                <PartnerAvatar id={r.partner.id} name={r.partner.name} hasLogo={r.partner.hasLogo} size={52} />
                <PositionBadge n={r.position} size="lg" />
              </div>
              <h3 className="mt-4 truncate font-display text-2xl font-bold uppercase tracking-wide text-white">{r.partner.name}</h3>
              <div className="track-line my-4" />
              <div className="flex items-end justify-between">
                <div><p className="eyebrow !text-[11px]">Points</p><p className="num text-2xl font-semibold text-white">{r.points}</p></div>
                <div><p className="eyebrow !text-[11px]">Registrations</p><p className="num text-2xl font-semibold text-zinc-300">{r.registrations}</p></div>
                <StatusPill onTrack={r.onTrack} />
              </div>
            </Link>
          ))}
        </div>
      )}
    </>
  );
}
