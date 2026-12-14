"use client";
import { useState } from "react";
import { PartnerAvatar } from "../ui";
import { call, fileToLogo, Notice, useRun } from "./api";

export interface AdminPartner { id: number; name: string; slug: string; contactPerson: string | null; contactEmail: string | null; contactPhone: string | null; hasLogo: boolean; status: "active" | "inactive"; isSample: boolean; registrations: number; points: number }

function PartnerForm({ partner, onDone }: { partner?: AdminPartner; onDone: () => void }) {
  const { busy, error, run } = useRun();
  const [f, setF] = useState({ name: partner?.name ?? "", contactPerson: partner?.contactPerson ?? "", contactEmail: partner?.contactEmail ?? "", contactPhone: partner?.contactPhone ?? "", status: partner?.status ?? "active" });
  const [logo, setLogo] = useState<string | null>(null);
  const [removeLogo, setRemoveLogo] = useState(false);
  const [logoErr, setLogoErr] = useState<string | null>(null);
  const set = (k: string) => (e: React.ChangeEvent<any>) => setF({ ...f, [k]: e.target.value });

  async function pick(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]; if (!file) return;
    try { setLogo(await fileToLogo(file)); setLogoErr(null); setRemoveLogo(false); } catch (err: any) { setLogoErr(err.message); }
  }
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const payload = { ...f, logoDataUrl: logo, removeLogo };
    const r = await run(() => partner ? call("PUT", `/api/admin/partners/${partner.id}`, payload) : call("POST", "/api/admin/partners", payload), partner ? "Partner updated" : "Partner added");
    if (r) onDone();
  }
  return (
    <form onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
      <div className="sm:col-span-2"><label className="label">Community partner name *</label><input className="input" required minLength={2} maxLength={80} value={f.name} onChange={set("name")} /></div>
      <div><label className="label">Contact person</label><input className="input" value={f.contactPerson} onChange={set("contactPerson")} /></div>
      <div><label className="label">Contact e-mail</label><input type="email" className="input" value={f.contactEmail} onChange={set("contactEmail")} /></div>
      <div><label className="label">Contact phone</label><input className="input" value={f.contactPhone} onChange={set("contactPhone")} /></div>
      <div><label className="label">Status</label>
        <select className="input" value={f.status} onChange={set("status")}><option value="active">Active (on the leaderboard)</option><option value="inactive">Inactive (hidden)</option></select></div>
      <div className="sm:col-span-2">
        <label className="label">Logo (PNG, JPG, WebP or SVG)</label>
        <div className="flex flex-wrap items-center gap-4">
          {logo ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={logo} alt="Logo preview" className="h-14 w-14 rounded-lg border border-edge bg-white/95 object-contain p-0.5" /> : partner && <PartnerAvatar id={partner.id} name={partner.name} hasLogo={partner.hasLogo && !removeLogo} size={56} />}
          <input type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" onChange={pick} className="text-sm text-zinc-400 file:mr-3 file:rounded-lg file:border file:border-edge file:bg-panel file:px-3 file:py-2 file:text-sm file:text-zinc-200" />
          {partner?.hasLogo && !logo && <label className="flex items-center gap-2 text-sm text-zinc-400"><input type="checkbox" checked={removeLogo} onChange={(e) => setRemoveLogo(e.target.checked)} />Remove logo</label>}
        </div>
        {logoErr && <p className="mt-2 text-sm text-apex-soft">{logoErr}</p>}
      </div>
      <div className="sm:col-span-2 space-y-3"><Notice error={error} /><div className="flex gap-2"><button className="btn btn-primary" disabled={busy}>{busy ? "Saving…" : partner ? "Save changes" : "Add partner"}</button><button type="button" className="btn" onClick={onDone}>Cancel</button></div></div>
    </form>
  );
}

export function PartnersManager({ partners }: { partners: AdminPartner[] }) {
  const [editing, setEditing] = useState<number | "new" | null>(null);
  return (
    <div className="space-y-6">
      <div className="flex justify-end">{editing !== "new" && <button className="btn btn-primary" onClick={() => setEditing("new")}>+ Add community partner</button>}</div>
      {editing === "new" && <div className="card card-pad"><h2 className="h-display mb-4 text-2xl">New community partner</h2><PartnerForm onDone={() => setEditing(null)} /></div>}
      <div className="card overflow-x-auto">
        <table className="w-full min-w-[640px]">
          <thead className="border-b border-edge bg-asphalt/60"><tr><th className="th">Partner</th><th className="th">Contact</th><th className="th text-right">Reg.</th><th className="th text-right">Pts</th><th className="th">Status</th><th className="th" /></tr></thead>
          <tbody>
            {partners.map((p) => editing === p.id ? (
              <tr key={p.id}><td colSpan={6} className="p-5"><PartnerForm partner={p} onDone={() => setEditing(null)} /></td></tr>
            ) : (
              <tr key={p.id} className="border-b border-edge/60 last:border-0">
                <td className="td"><div className="flex items-center gap-3"><PartnerAvatar id={p.id} name={p.name} hasLogo={p.hasLogo} size={32} /><span className="text-zinc-100">{p.name}</span>{p.isSample && <span className="chip !text-brand-soft">sample</span>}</div></td>
                <td className="td text-sm text-zinc-400">{p.contactPerson ?? "—"}<div className="text-xs text-zinc-600">{[p.contactEmail, p.contactPhone].filter(Boolean).join(" · ")}</div></td>
                <td className="td num text-right">{p.registrations}</td><td className="td num text-right text-white">{p.points}</td>
                <td className="td"><span className={`chip ${p.status === "active" ? "!text-go" : ""}`}>{p.status}</span></td>
                <td className="td text-right"><button className="btn btn-sm" onClick={() => setEditing(p.id)}>Edit</button></td>
              </tr>
            ))}
            {partners.length === 0 && <tr><td colSpan={6} className="px-4 py-12 text-center text-sm text-zinc-500">No partners yet. Add your first community partner above.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}
