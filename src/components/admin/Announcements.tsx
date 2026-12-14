"use client";
import { useState } from "react";
import { AnnouncementConfig } from "@/lib/settings";
import { call, Notice, useRun } from "./api";

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export function AnnouncementSettingsForm({ initial, timezone, cloudConfigured }: { initial: AnnouncementConfig; timezone: string; cloudConfigured: boolean }) {
  const { busy, error, ok, run } = useRun();
  const [f, setF] = useState({ ...initial, timezone });
  const set = (k: string) => (e: React.ChangeEvent<any>) => setF({ ...f, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value });
  return (
    <form className="card card-pad grid gap-4 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); run(() => call("PUT", "/api/admin/settings/announcements", { ...f, weeklyDay: Number(f.weeklyDay) }), "Announcement settings saved"); }}>
      <div className="sm:col-span-2"><p className="eyebrow">Announcement settings</p></div>
      <div><label className="label">WhatsApp Community invite link</label><input className="input" type="url" placeholder="https://chat.whatsapp.com/…" value={f.communityLink} onChange={set("communityLink")} /></div>
      <div><label className="label">Announcement group name</label><input className="input" required value={f.announcementGroupName} onChange={set("announcementGroupName")} /></div>
      <div className="sm:col-span-2"><label className="label">Direct link to the announcement group (optional)</label><input className="input" type="url" placeholder="https://chat.whatsapp.com/… (if you have a separate invite link for it)" value={f.groupLink} onChange={set("groupLink")} /></div>

      <div className="rounded-xl border border-edge p-4">
        <label className="flex items-center gap-2 text-sm text-zinc-200"><input type="checkbox" checked={f.dailyEnabled} onChange={set("dailyEnabled")} />Daily Top 5 announcement</label>
        <label className="label mt-3">Time ({f.timezone})</label><input className="input" type="time" required value={f.dailyTime} onChange={set("dailyTime")} />
      </div>
      <div className="rounded-xl border border-edge p-4">
        <label className="flex items-center gap-2 text-sm text-zinc-200"><input type="checkbox" checked={f.weeklyEnabled} onChange={set("weeklyEnabled")} />Weekly Top 5 announcement</label>
        <div className="mt-3 grid grid-cols-2 gap-3"><div><label className="label">Day</label><select className="input" value={f.weeklyDay} onChange={set("weeklyDay")}>{DAYS.map((d, i) => <option key={d} value={i}>{d}</option>)}</select></div>
          <div><label className="label">Time</label><input className="input" type="time" required value={f.weeklyTime} onChange={set("weeklyTime")} /></div></div>
        {Number(f.weeklyDay) === 1 && <p className="mt-2 text-xs text-zinc-500">On Mondays the weekly message reports the week that just ended.</p>}
      </div>

      <div><label className="label">Timezone (IANA)</label><input className="input" required value={f.timezone} onChange={set("timezone")} list="tz" /><datalist id="tz"><option value="Asia/Kolkata" /><option value="UTC" /><option value="Asia/Dubai" /><option value="Europe/London" /><option value="America/New_York" /></datalist></div>
      <div><label className="label">Delivery method</label>
        <select className="input" value={f.delivery} onChange={set("delivery")}><option value="manual">Manual share (copy / open WhatsApp) — recommended</option><option value="cloud_api" disabled={!cloudConfigured}>WhatsApp Business API{cloudConfigured ? "" : " (not configured)"}</option></select></div>
      <label className="flex items-center gap-2 text-sm text-zinc-300 sm:col-span-2"><input type="checkbox" checked={f.requireApproval} onChange={set("requireApproval")} />Require preview and approval before an announcement can be published (recommended)</label>
      <div className="sm:col-span-2 space-y-3"><Notice error={error} ok={ok} /><button className="btn btn-primary" disabled={busy}>{busy ? "Saving…" : "Save settings"}</button></div>
    </form>
  );
}

export function GenerateBar() {
  const { busy, error, ok, run } = useRun();
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        <button className="btn" disabled={busy} onClick={() => run(() => call("POST", "/api/admin/announcements", { kind: "daily" }), "Today’s daily announcement generated")}>Generate today’s Daily Top 5</button>
        <button className="btn" disabled={busy} onClick={() => run(() => call("POST", "/api/admin/announcements", { kind: "weekly" }), "This week’s announcement generated")}>Generate this week’s Weekly Top 5</button>
        <button className="btn btn-ghost" disabled={busy} onClick={() => run(() => call("POST", "/api/admin/announcements", { tick: true }), "Scheduler checked")}>Run scheduler now</button>
      </div>
      <Notice error={error} ok={ok} />
    </div>
  );
}

export interface AnnouncementView { id: number; kind: "daily" | "weekly"; periodLabel: string; message: string; status: "draft" | "approved" | "published" | "skipped"; generatedAt: string; publishedAt: string | null; delivery: string | null }

export async function copyText(t: string) {
  try { await navigator.clipboard.writeText(t); return true; } catch {
    const ta = document.createElement("textarea"); ta.value = t; ta.style.position = "fixed"; ta.style.opacity = "0"; document.body.appendChild(ta); ta.select();
    const r = document.execCommand("copy"); ta.remove(); return r;
  }
}

const TONE = { draft: "!text-[#E8B931]", approved: "!text-brand-soft", published: "!text-go", skipped: "" } as const;

export function AnnouncementCard({ a, isAdmin, cloud, groupName }: { a: AnnouncementView; isAdmin: boolean; cloud: boolean; groupName: string }) {
  const { busy, error, ok, run } = useRun();
  const [copied, setCopied] = useState(false);
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState(a.message);
  const locked = a.status === "published" || a.status === "skipped";
  const act = (path: string, msg: string) => run(() => call("POST", `/api/admin/announcements/${a.id}/${path}`), msg);
  async function copy() { setCopied(await copyText(a.message)); setTimeout(() => setCopied(false), 2000); }
  return (
    <article className="card overflow-hidden">
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-edge px-5 py-3.5">
        <div className="flex items-center gap-3"><span className="chip">{a.kind}</span><span className="font-display text-lg font-semibold uppercase tracking-wide text-white">{a.periodLabel}</span></div>
        <span className={`chip ${TONE[a.status]}`}>{a.status}{a.status === "published" && a.delivery ? ` · ${a.delivery === "cloud_api" ? "API" : "manual"}` : ""}</span>
      </header>
      <div className="grid gap-5 p-5 lg:grid-cols-[minmax(0,1fr)_260px]">
        {editing ? (
          <textarea className="input min-h-[280px] font-mono text-xs leading-relaxed" value={text} onChange={(e) => setText(e.target.value)} aria-label="Edit message" />
        ) : (
          <div className="rounded-2xl rounded-tl-sm border border-[#1f3a2c] bg-[#0f2a1f] p-4 shadow-inner" aria-label="WhatsApp message preview">
            <pre className="whitespace-pre-wrap break-words font-sans text-[14px] leading-relaxed text-zinc-100">{a.message}</pre>
          </div>
        )}
        <div className="flex flex-col gap-2">
          <button className="btn" onClick={copy}>{copied ? "✓ Copied" : "Copy message"}</button>
          {isAdmin && (<>
            {a.status !== "published" && (
              <a className={`btn ${a.status === "approved" ? "btn-primary" : ""} ${a.status === "draft" || a.status === "skipped" ? "pointer-events-none opacity-50" : ""}`} target="_blank" rel="noopener noreferrer"
                href={`https://wa.me/?text=${encodeURIComponent(a.message)}`} aria-disabled={a.status !== "approved"}>Open in WhatsApp →</a>)}
            {!locked && !editing && a.status === "draft" && <button className="btn btn-primary" disabled={busy} onClick={() => act("approve", "Approved")}>Approve</button>}
            {a.status === "approved" && <button className="btn" disabled={busy} onClick={() => act("publish", "Marked as posted")}>✓ I’ve posted it in “{groupName}”</button>}
            {a.status === "approved" && cloud && <button className="btn" disabled={busy} onClick={() => act("send", "Sent via WhatsApp Business API")}>Send via Business API</button>}
            {!locked && !editing && <button className="btn" disabled={busy} onClick={() => act("regenerate", "Refreshed with the latest standings")}>Refresh with latest data</button>}
            {!locked && !editing && <button className="btn btn-ghost" onClick={() => setEditing(true)}>Edit text</button>}
            {editing && (<>
              <button className="btn btn-primary" disabled={busy} onClick={async () => { const r = await run(() => call("PUT", `/api/admin/announcements/${a.id}`, { message: text }), "Saved — approve again to publish"); if (r) setEditing(false); }}>Save edits</button>
              <button className="btn" onClick={() => { setEditing(false); setText(a.message); }}>Cancel</button></>)}
            {!locked && !editing && <button className="btn btn-ghost !text-zinc-500" disabled={busy} onClick={() => act("skip", "Skipped")}>Skip this one</button>}
          </>)}
          <Notice error={error} ok={ok} />
          <p className="num mt-auto text-[11px] text-zinc-600">Generated {new Date(a.generatedAt).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })}{a.publishedAt ? ` · posted ${new Date(a.publishedAt).toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })}` : ""}</p>
        </div>
      </div>
    </article>
  );
}
