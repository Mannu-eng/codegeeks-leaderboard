import { ScoringConfig } from "@/lib/settings";

export function PointsSystem({ scoring }: { scoring: ScoringConfig }) {
  const items = [
    { label: "Verified registration", pts: scoring.registration, note: "per participant — only verified registrations count" },
    ...scoring.milestones.map((m) => ({ label: `${m.count} verified registrations`, pts: m.bonus, note: "one-time milestone bonus" })),
    { label: "Successful promotional campaign", pts: scoring.campaignSuccess, note: "awarded by CodeGeeks admins" },
    { label: "Outstanding promotional performance", pts: scoring.campaignOutstanding, note: "bonus, awarded by CodeGeeks admins" },
  ];
  return (
    <section className="card card-pad" aria-label="How points are calculated">
      <p className="eyebrow mb-1.5">Scoring rules</p>
      <h2 className="h-display text-3xl">How points work</h2>
      <ul className="mt-5 divide-y divide-edge/60">
        {items.map((i) => (
          <li key={i.label} className="flex items-center justify-between gap-4 py-3">
            <div>
              <p className="text-sm font-medium text-zinc-100">{i.label}</p>
              <p className="text-xs text-zinc-500">{i.note}</p>
            </div>
            <p className="num whitespace-nowrap text-xl font-semibold text-white">+{i.pts}<span className="ml-1 text-xs font-normal text-zinc-500">pts</span></p>
          </li>
        ))}
      </ul>
      <p className="mt-4 text-xs leading-relaxed text-zinc-500">
        Duplicate registrations are blocked. Rejected or removed registrations lose their points, and milestone bonuses are awarded once — never repeatedly.
        Daily and weekly boards reset automatically (weeks start on Monday); full history is always kept.
      </p>
    </section>
  );
}
