"use client";
import { useState } from "react";
import { call, Notice, useRun } from "./api";

export function AwardForm({ partners, scoring }: { partners: { id: number; name: string }[]; scoring: { campaignSuccess: number; campaignOutstanding: number } }) {
  const { busy, error, ok, run } = useRun();
  const [f, setF] = useState({ partnerId: "", type: "campaignSuccess", points: "", reason: "" });
  const set = (k: string) => (e: React.ChangeEvent<any>) => setF({ ...f, [k]: e.target.value });
  const custom = f.type === "bonus" || f.type === "adjustment";
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const r = await run(() => call("POST", "/api/admin/points", { partnerId: Number(f.partnerId), type: f.type, reason: f.reason, points: custom ? Number(f.points) : undefined }), "Points recorded");
    if (r) setF({ ...f, points: "", reason: "" });
  }
  return (
    <form onSubmit={submit} className="card card-pad grid gap-4 sm:grid-cols-2">
      <div className="sm:col-span-2"><p className="eyebrow">Award or adjust points</p></div>
      <div><label className="label">Community partner *</label><select className="input" required value={f.partnerId} onChange={set("partnerId")}><option value="">Select…</option>{partners.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></div>
      <div><label className="label">Type</label>
        <select className="input" value={f.type} onChange={set("type")}>
          <option value="campaignSuccess">Successful promotional campaign (+{scoring.campaignSuccess})</option>
          <option value="campaignOutstanding">Outstanding promotional performance (+{scoring.campaignOutstanding})</option>
          <option value="bonus">Custom bonus</option><option value="adjustment">Manual adjustment (can be negative)</option>
        </select></div>
      {custom && <div><label className="label">Points {f.type === "adjustment" ? "(use − to deduct)" : ""}</label><input type="number" className="input" required value={f.points} onChange={set("points")} /></div>}
      <div className={custom ? "" : "sm:col-span-2"}><label className="label">Reason / campaign *</label><input className="input" required minLength={3} maxLength={200} value={f.reason} onChange={set("reason")} placeholder="e.g. Poster drive at Tech Fest" /></div>
      <div className="sm:col-span-2 space-y-3"><Notice error={error} ok={ok} /><button className="btn btn-primary" disabled={busy}>{busy ? "Saving…" : "Record points"}</button></div>
    </form>
  );
}

export interface LedgerRow { id: number; partner: string; kind: string; points: number; reason: string; when: string; by: string | null; voided: boolean; voidReason: string | null }

export function LedgerTable({ rows }: { rows: LedgerRow[] }) {
  const { busy, error, ok, run } = useRun();
  const [voiding, setVoiding] = useState<number | null>(null); const [reason, setReason] = useState("");
  async function v(id: number) { const r = await run(() => call("POST", `/api/admin/points/${id}/void`, { reason }), "Entry voided"); if (r) { setVoiding(null); setReason(""); } }
  return (
    <div className="space-y-3">
      <Notice error={error} ok={ok} />
      <div className="card overflow-x-auto">
        <table className="w-full min-w-[720px]">
          <thead className="border-b border-edge bg-asphalt/60"><tr><th className="th">When</th><th className="th">Partner</th><th className="th">Type</th><th className="th">Reason</th><th className="th text-right">Points</th><th className="th" /></tr></thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className={`border-b border-edge/60 last:border-0 ${r.voided ? "opacity-45" : ""}`}>
                <td className="td num whitespace-nowrap text-xs text-zinc-500">{r.when}</td><td className="td text-sm text-zinc-200">{r.partner}</td>
                <td className="td"><span className="chip">{r.kind}</span></td>
                <td className="td text-sm text-zinc-400">{r.reason}{r.by && <span className="text-xs text-zinc-600"> · {r.by}</span>}{r.voided && <span className="block text-xs text-apex-soft">voided: {r.voidReason}</span>}</td>
                <td className={`td num text-right font-semibold ${r.points < 0 ? "text-apex-soft" : "text-white"} ${r.voided ? "line-through" : ""}`}>{r.points > 0 ? "+" : ""}{r.points}</td>
                <td className="td text-right">
                  {!r.voided && !["registration", "milestone"].includes(r.kind) && (voiding === r.id ? (
                    <div className="flex items-center justify-end gap-2"><input className="input !w-44" autoFocus placeholder="Reason" value={reason} onChange={(e) => setReason(e.target.value)} /><button className="btn btn-sm btn-danger" disabled={busy || reason.trim().length < 3} onClick={() => v(r.id)}>Void</button><button className="btn btn-sm" onClick={() => setVoiding(null)}>×</button></div>
                  ) : <button className="btn btn-sm" onClick={() => { setVoiding(r.id); setReason(""); }}>Void</button>)}
                </td>
              </tr>
            ))}
            {rows.length === 0 && <tr><td colSpan={6} className="px-4 py-12 text-center text-sm text-zinc-500">No points recorded yet.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
