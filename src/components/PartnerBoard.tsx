"use client";

import Link from "next/link";
import { useState } from "react";
import type { ScoringConfig } from "@/lib/settings";
import { LiveRefresh } from "./LiveRefresh";
import styles from "./PartnerBoard.module.css";

type Row = {
  position: number;
  registrations: number;
  points: number;
  name: string;
  slug: string;
  breakdown: Record<string, number>;
};

const categories = [
  ["registration", "Registrations", "#ff3828"],
  ["campaign", "Campaigns", "#ff905c"],
  ["bonus", "Bonuses", "#45d3d9"],
  ["milestone", "Milestones", "#ffd154"],
  ["adjustment", "Adjustments", "#aa89ff"],
];
const medals = ["#ffd051", "#ced4df", "#e6995a"];
const fmt = (n: number) => n.toLocaleString("en-IN");
const positive = (row: Row) => Object.values(row.breakdown).reduce((n, v) => n + Math.max(0, v), 0);

export function PartnerBoard({ rows, scoring, sample }: {
  rows: Row[]; scoring: ScoringConfig; sample: boolean;
}) {
  const [query, setQuery] = useState("");
  const [limit, setLimit] = useState(0);
  const matches = rows.filter(r => (!limit || r.position <= limit) &&
    r.name.toLowerCase().includes(query.trim().toLowerCase()));
  const max = rows.reduce((n, row) => Math.max(n, positive(row)), 1);
  const best = rows[0]?.points ?? 0;
  const tied = rows.length > 1 && best === rows[1].points;
  const rules: [string, number, string][] = [
    ["Verified registration", scoring.registration, categories[0][2]],
    ["Successful campaign", scoring.campaignSuccess, categories[1][2]],
    ["Outstanding performance", scoring.campaignOutstanding, categories[2][2]],
    ...scoring.milestones.map(({ count, bonus }): [string, number, string] =>
      [fmt(count) + " verified registrations", bonus, categories[3][2]]),
  ];

  return (
    <div className={styles.board}>
      <h1>Community Partner Leaderboard</h1>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-zinc-400">
        {sample && <strong className="text-amber-300">Sample data</strong>}
        <span>{rows.length} partners · {fmt(rows.reduce((s,r) => s + r.registrations, 0))} verified registrations · {fmt(rows.reduce((s,r) => s + r.points, 0))} points</span>
        <LiveRefresh />
      </div>
      <div className={styles.hero}>
        <section className={styles.podium} aria-label="Top three">
          {[1,0,2].map(i => {
            const r = rows[i];
            return (
              <div key={i} className={styles.seat}>
                <span className={styles.badge} style={{background: medals[i]}}>P{i+1}</span>
                <strong>{r ? <Link href={`/partners/${r.slug}`}>{r.name}</Link> : "Open seat"}</strong>
                <small>{r ? fmt(r.registrations) + " verified" : "—"}</small>
                <div className={styles.score}>{r ? fmt(r.points) : "—"}<small> pts</small></div>
                <div className={styles.step} style={{borderColor: medals[i]}} aria-hidden>{i+1}</div>
              </div>
            );
          })}
        </section>
        <section id="points" className={styles.rules}>
          <h2>How to score <small>Points</small></h2>
          {rules.map(([name, points, color]) => (
            <div key={name}><span><i style={{background:color}}/>{name}</span><b>+{fmt(points)}</b></div>
          ))}
          <small>Each milestone bonus applies once per partner.</small>
        </section>
      </div>
      <div className={styles.filters}>
        <input type="search" value={query} aria-label="Search partners" placeholder="Search partners" onChange={e=>setQuery(e.target.value)} />
        <select value={limit} aria-label="Filter positions" onChange={e=>setLimit(Number(e.target.value))}>
          <option value={0}>All positions</option>
          {[3,5,10].map(n=><option value={n} key={n}>Top {n}</option>)}
        </select>
        <small aria-live="polite">{matches.length} of {rows.length}</small>
      </div>
      {tied && <p className="mb-3 text-xs text-zinc-400">Ties are sorted by verified registrations, then by name.</p>}
      <div className={styles.legend}>
        {categories.map(([key,label,color])=><span key={key}><i style={{background:color}}/>{label}</span>)}
      </div>
      <div className={styles.row} aria-hidden="true">
        <span>Pos</span><span>Partner</span><span>Verified</span><span>Points breakdown</span><span>Gap</span><span>Total</span>
      </div>
      {matches.map(r => {
        const details = categories.filter(([k])=>r.breakdown[k]).map(([k,l])=>l + " " + fmt(r.breakdown[k])).join(", ");
        const gap = best - r.points;
        return (
          <Link key={r.slug} href={`/partners/${r.slug}`} className={styles.row} title={details}
            aria-label={`Position ${r.position}, ${r.name}, ${r.registrations} verified, ${r.points} points. ${details}`}>
            <b className={r.position <= 3 ? styles.badge : ""} style={{background:medals[r.position-1]}}>{r.position}</b>
            <strong>{r.name}</strong>
            <span>{fmt(r.registrations)}</span>
            <span className={styles.bar}>
              {categories.map(([k,,color])=><i key={k} style={{background:color,width:100*Math.max(0,r.breakdown[k] || 0)/max+"%"}}/>)}
              {r.breakdown.adjustment < 0 && <small>{fmt(r.breakdown.adjustment)}</small>}
            </span>
            <small>{gap ? "−"+fmt(gap) : tied ? "Tied" : "Leader"}</small>
            <b>{fmt(r.points)}</b>
          </Link>
        );
      })}
      {!matches.length && <p className="py-10 text-center text-zinc-400">{rows.length ? "No matches. Try another name or select all positions." : "Standings will appear when partners are added."}</p>}
    </div>
  );
}
