"use client";
import { useMemo, useState } from "react";
import { call, Notice, useRun } from "./api";

export interface AdminReg { id: number; partnerId: number; partner: string; name: string; email: string; phone: string | null; status: "pending" | "verified" | "rejected"; registeredAt: string; verifiedAt: string | null; notes: string | null }

export function RegistrationForm({ partners }: { partners: { id: number; name: string }[] }) {
  const { busy, error, ok, run } = useRun();
  const blank = { partnerId: "", participantName: "", participantEmail: "", participantPhone: "", registeredAt: "", notes: "", verifyNow: false };
  const [f, setF] = useState<any>(blank);
  const set = (k: string) => (e: React.ChangeEvent<any>) => setF({ ...f, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value });
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const r = await run(() => call("POST", "/api/admin/registrations", { ...f, partnerId: Number(f.partnerId) }), f.verifyNow ? "Registration added and verified" : "Registration added — awaiting verification");
    if (r) setF({ ...blank, partnerId: f.partnerId });
  }
  return (
    <form onSubmit={submit} className="card card-pad grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      <div className="sm:col-span-2 lg:col-span-3"><p className="eyebrow">Add registration record</p></div>
      <div><label className="label">Community partner *</label>
        <select className="input" required value={f.partnerId} onChange={set("partnerId")}><option value="">Select…</option>{partners.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></div>
      <div><label className="label">Participant name *</label><input className="input" required minLength={2} value={f.participantName} onChange={set("participantName")} /></div>
      <div><label className="label">Participant e-mail *</label><input type="email" className="input" required value={f.participantEmail} onChange={set("participantEmail")} /></div>
      <div><label className="label">Phone (optional)</label><input className="input" value={f.participantPhone} onChange={set("participantPhone")} /></div>
      <div><label className="label">Registered at (blank = now)</label><input type="datetime-local" className="input" value={f.registeredAt} onChange={set("registeredAt")} /></div>
      <div><label className="label">Notes</label><input className="input" maxLength={300} value={f.notes} onChange={set("notes")} /></div>
      <label className="flex items-center gap-2 text-sm text-zinc-300 sm:col-span-2 lg:col-span-3"><input type="checkbox" checked={f.verifyNow} onChange={set("verifyNow")} />Mark as verified immediately (points are awarded at the registration time)</label>
      <div className="sm:col-span-2 lg:col-span-3 space-y-3"><Notice error={error} ok={ok} /><button className="btn btn-primary" disabled={busy}>{busy ? "Adding…" : "Add registration"}</button></div>
    </form>
  );
}

const STATUS_TONE = { pending: "!text-[#E8B931]", verified: "!text-go", rejected: "!text-apex-soft" } as const;

export function RegistrationTable({ rows, fmt, compact = false }: { rows: AdminReg[]; fmt: Record<number, string>; compact?: boolean }) {
  const { busy, error, ok, run } = useRun();
  const [q, setQ] = useState(""); const [status, setStatus] = useState<string>(compact ? "pending" : "all");
  const [deleting, setDeleting] = useState<number | null>(null); const [reason, setReason] = useState("");
  const view = useMemo(() => rows.filter((r) => (status === "all" || r.status === status) && `${r.name} ${r.email} ${r.partner} ${r.phone ?? ""}`.toLowerCase().includes(q.toLowerCase())), [rows, q, status]);
  const set = (id: number, s: string, msg: string) => run(() => call("PATCH", `/api/admin/registrations/${id}`, { status: s }), msg);
  async function del(id: number) { const r = await run(() => call("DELETE", `/api/admin/registrations/${id}`, { reason }), "Registration deleted (audit-logged)"); if (r) { setDeleting(null); setReason(""); } }
  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-3 sm:flex-row">
        <input className="input" placeholder="Search participant, e-mail or partner…" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search registrations" />
        <select className="input sm:w-44" value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Filter by status"><option value="all">All statuses</option><option value="pending">Pending</option><option value="verified">Verified</option><option value="rejected">Rejected</option></select>
      </div>
      <Notice error={error} ok={ok} />
      <div className="card overflow-x-auto">
        <table className="w-full min-w-[720px]">
          <thead className="border-b border-edge bg-asphalt/60"><tr><th className="th">Participant</th><th className="th">Partner</th><th className="th">Registered</th><th className="th">Status</th><th className="th text-right">Actions</th></tr></thead>
          <tbody>
            {view.slice(0, compact ? 8 : 200).map((r) => (
              <tr key={r.id} className="border-b border-edge/60 align-top last:border-0">
                <td className="td"><p className="text-zinc-100">{r.name}</p><p className="text-xs text-zinc-500">{r.email}{r.phone ? ` · ${r.phone}` : ""}</p>{r.notes && <p className="text-xs text-zinc-600">“{r.notes}”</p>}</td>
                <td className="td text-sm text-zinc-300">{r.partner}</td>
                <td className="td num text-xs text-zinc-500">{fmt[r.id]}</td>
                <td className="td"><span className={`chip ${STATUS_TONE[r.status]}`}>{r.status}</span></td>
                <td className="td">
                  {deleting === r.id ? (
                    <div className="flex flex-col items-end gap-2">
                      <input className="input !w-56" autoFocus placeholder="Reason for deleting (required)" value={reason} onChange={(e) => setReason(e.target.value)} />
                      <div className="flex gap-2"><button className="btn btn-sm btn-danger" disabled={busy || reason.trim().length < 3} onClick={() => del(r.id)}>Confirm delete</button><button className="btn btn-sm" onClick={() => setDeleting(null)}>Cancel</button></div>
                    </div>
                  ) : (
                    <div className="flex flex-wrap justify-end gap-2">
                      {r.status !== "verified" && <button className="btn btn-sm btn-primary" disabled={busy} onClick={() => set(r.id, "verified", "Verified — points awarded")}>Verify</button>}
                      {r.status !== "rejected" && <button className="btn btn-sm" disabled={busy} onClick={() => set(r.id, "rejected", "Rejected")}>Reject</button>}
                      {!compact && <button className="btn btn-sm btn-danger" onClick={() => { setDeleting(r.id); setReason(""); }}>Delete</button>}
                    </div>
                  )}
                </td>
              </tr>
            ))}
            {view.length === 0 && <tr><td colSpan={5} className="px-4 py-12 text-center text-sm text-zinc-500">{rows.length ? "Nothing matches." : compact ? "No registrations are waiting for verification." : "No registrations recorded yet."}</td></tr>}
          </tbody>
        </table>
      </div>
      {!compact && view.length > 200 && <p className="text-xs text-zinc-600">Showing the first 200 matches — refine the search.</p>}
    </div>
  );
}
