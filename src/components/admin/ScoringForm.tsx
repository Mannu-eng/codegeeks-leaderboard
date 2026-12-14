"use client";
import { useState } from "react";
import { ScoringConfig } from "@/lib/settings";
import { call, Notice, useRun } from "./api";

export function ScoringForm({ initial }: { initial: ScoringConfig }) {
  const { busy, error, ok, run } = useRun();
  const [f, setF] = useState({ registration: String(initial.registration), campaignSuccess: String(initial.campaignSuccess), campaignOutstanding: String(initial.campaignOutstanding) });
  const [ms, setMs] = useState(initial.milestones.map((m) => ({ count: String(m.count), bonus: String(m.bonus) })));
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    await run(() => call("PUT", "/api/admin/settings/scoring", {
      registration: Number(f.registration), campaignSuccess: Number(f.campaignSuccess), campaignOutstanding: Number(f.campaignOutstanding),
      milestones: ms.map((m) => ({ count: Number(m.count), bonus: Number(m.bonus) })),
    }), "Scoring updated");
  }
  return (
    <form onSubmit={submit} className="card card-pad space-y-6">
      <div className="grid gap-4 sm:grid-cols-3">
        <div><label className="label">Points per verified registration</label><input type="number" min={0} className="input" value={f.registration} onChange={(e) => setF({ ...f, registration: e.target.value })} /></div>
        <div><label className="label">Successful campaign</label><input type="number" min={0} className="input" value={f.campaignSuccess} onChange={(e) => setF({ ...f, campaignSuccess: e.target.value })} /></div>
        <div><label className="label">Outstanding performance bonus</label><input type="number" min={0} className="input" value={f.campaignOutstanding} onChange={(e) => setF({ ...f, campaignOutstanding: e.target.value })} /></div>
      </div>
      <div>
        <p className="eyebrow mb-3">Registration milestones (one-time bonus each)</p>
        <div className="space-y-2">
          {ms.map((m, i) => (
            <div key={i} className="flex items-center gap-3">
              <input type="number" min={1} className="input !w-28" aria-label="Registrations" value={m.count} onChange={(e) => setMs(ms.map((x, j) => (j === i ? { ...x, count: e.target.value } : x)))} />
              <span className="text-sm text-zinc-500">verified registrations →</span>
              <input type="number" min={0} className="input !w-28" aria-label="Bonus" value={m.bonus} onChange={(e) => setMs(ms.map((x, j) => (j === i ? { ...x, bonus: e.target.value } : x)))} />
              <span className="text-sm text-zinc-500">bonus pts</span>
              <button type="button" className="btn btn-sm btn-ghost" onClick={() => setMs(ms.filter((_, j) => j !== i))} aria-label="Remove milestone">✕</button>
            </div>
          ))}
        </div>
        <button type="button" className="btn btn-sm mt-3" onClick={() => setMs([...ms, { count: "", bonus: "" }])} disabled={ms.length >= 12}>+ Add milestone</button>
      </div>
      <p className="rounded-lg border border-edge bg-asphalt/60 p-3 text-xs leading-relaxed text-zinc-500">
        Changes apply going forward: points already in the ledger keep the value they were awarded at. Newly added milestones are awarded once to partners who have already reached them; a milestone is never awarded twice.
      </p>
      <Notice error={error} ok={ok} />
      <button className="btn btn-primary" disabled={busy}>{busy ? "Saving…" : "Save scoring system"}</button>
    </form>
  );
}
