"use client";
import { useState } from "react";
import { call, Notice, useRun } from "./api";

export function SettingsPanel({ admins, sampleCount }: { admins: { email: string; name: string | null }[]; sampleCount: number }) {
  const p = useRun(), s = useRun();
  const [pw, setPw] = useState({ current: "", next: "" });
  const [confirmClear, setConfirmClear] = useState(false);
  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <section className="card card-pad space-y-3">
        <p className="eyebrow">Editor access</p>
        <p className="text-sm text-zinc-400">This site is public to read. Exactly one person can edit it:</p>
        <p className="rounded-lg border border-edge bg-asphalt/60 px-3 py-2 text-sm text-zinc-100">{admins[0]?.name || admins[0]?.email}<span className="ml-2 text-xs text-zinc-600">{admins[0]?.name ? admins[0]?.email : ""}</span></p>
        <p className="text-xs leading-relaxed text-zinc-600">There is no sign-up and no way to add more editors from the website. To hand access to someone else, see “Changing the editor” in the README.</p>
      </section>
      <div className="space-y-6">
        <form className="card card-pad space-y-3" onSubmit={async (e) => { e.preventDefault(); const r = await p.run(() => call("POST", "/api/admin/password", pw), "Password changed", false); if (r) setPw({ current: "", next: "" }); }}>
          <p className="eyebrow">Change my password</p>
          <input className="input" type="password" required autoComplete="current-password" placeholder="Current password" value={pw.current} onChange={(e) => setPw({ ...pw, current: e.target.value })} />
          <input className="input" type="password" required minLength={10} autoComplete="new-password" placeholder="New password (10+ characters)" value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} />
          <Notice error={p.error} ok={p.ok} /><button className="btn" disabled={p.busy}>Update password</button>
        </form>
        <section className="card card-pad space-y-3">
          <p className="eyebrow">Sample data</p>
          {sampleCount > 0 ? (<>
            <p className="text-sm text-zinc-400">{sampleCount} sample partner{sampleCount === 1 ? "" : "s"} (with their registrations and points) are loaded for testing. Remove them before going live.</p>
            {confirmClear ? <div className="flex gap-2"><button className="btn btn-danger" disabled={s.busy} onClick={() => s.run(() => call("DELETE", "/api/admin/sample"), "Sample data removed")}>Yes, delete sample data</button><button className="btn" onClick={() => setConfirmClear(false)}>Cancel</button></div>
              : <button className="btn btn-danger" onClick={() => setConfirmClear(true)}>Remove sample data…</button>}
            <Notice error={s.error} ok={s.ok} />
          </>) : <p className="text-sm text-zinc-500">No sample data is loaded.</p>}
        </section>
      </div>
    </div>
  );
}
