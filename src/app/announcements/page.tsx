import type { Metadata } from "next";
import Link from "next/link";
import { getSession } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { cloudApiConfigured, listAnnouncements, runTick } from "@/lib/announce";
import { fmtDayLong, fmtWeekRange } from "@/lib/time";
import { PageHeader, EmptyState } from "@/components/ui";
import { AnnouncementCard, AnnouncementSettingsForm, GenerateBar } from "@/components/admin/Announcements";
export const metadata: Metadata = { title: "Announcement Centre" };

export default async function AnnouncementCentre() {
  const session = await getSession();
  const s = await getSettings();
  const a = s.announcements;
  if (session) { try { await runTick(); } catch (e) { console.error("tick failed", e); } }
  const all = await listAnnouncements(40);
  const list = (session ? all : all.filter((x: any) => x.status === "published")).map((x: any) => ({
    id: x.id, kind: x.kind, periodLabel: x.kind === "daily" ? fmtDayLong(x.period_key) : `Week ${fmtWeekRange(x.period_key)}`, message: x.message, status: x.status,
    generatedAt: new Date(x.generated_at).toISOString(), publishedAt: x.published_at ? new Date(x.published_at).toISOString() : null, delivery: x.delivery,
  }));
  const cloud = cloudApiConfigured();

  return (
    <>
      <PageHeader eyebrow="WhatsApp" title="Announcement Centre" subtitle="Daily and weekly Top 5 messages for the Community Partner announcement group — generated automatically, previewed and approved by an administrator, then posted in one tap." />

      {!session && (
        <div className="card card-pad mb-8 flex flex-wrap items-center justify-between gap-4">
          <p className="text-sm text-zinc-400">Previously posted announcements are listed below. Administrators can sign in to preview, approve and share new ones.</p>
          <Link href="/admin/login?next=/announcements" className="btn btn-primary">Admin sign-in</Link>
        </div>
      )}

      {session && (
        <div className="space-y-8">
          <section className="card card-pad">
            <p className="eyebrow mb-1">How delivery works</p>
            <h2 className="h-display text-2xl">Posting to “{a.announcementGroupName}” only</h2>
            <p className="mt-3 max-w-3xl text-sm leading-relaxed text-zinc-400">
              WhatsApp does not let an app post into an existing Community announcement group using its invite link, and the official Business API cannot reach Communities. So messages are generated and scheduled automatically, you approve them, and one tap opens WhatsApp with the text pre-filled — choose the <b className="text-zinc-200">{a.announcementGroupName}</b> group and press send. Nothing is ever sent to the other groups in the Community.
            </p>
            <ol className="mt-4 grid gap-3 text-sm text-zinc-300 sm:grid-cols-4">
              {["Draft appears at the scheduled time", "Preview, edit if needed, and Approve", "Open in WhatsApp → pick the announcement group → Send", "Tap “I’ve posted it” to record it"].map((t, i) => (
                <li key={t} className="rounded-xl border border-edge p-3"><span className="num mb-1 block text-xs text-brand-soft">STEP {i + 1}</span>{t}</li>))}
            </ol>
            <div className="mt-5 flex flex-wrap gap-2">
              {a.groupLink && <a className="btn btn-primary" href={a.groupLink} target="_blank" rel="noopener noreferrer">Open announcement group ↗</a>}
              {a.communityLink && <a className="btn" href={a.communityLink} target="_blank" rel="noopener noreferrer">Open WhatsApp Community ↗</a>}
            </div>
          </section>
          <GenerateBar />
        </div>
      )}

      <section className="mt-10 space-y-5">
        <h2 className="h-display text-2xl">{session ? "Announcements" : "Posted announcements"}</h2>
        {list.length === 0 ? <EmptyState title="Nothing here yet" body={session ? "The first draft appears at the scheduled time, or generate one above." : "No announcements have been posted yet."} /> : list.map((x: any) => <AnnouncementCard key={x.id} a={x} isAdmin={!!session} cloud={cloud} groupName={a.announcementGroupName} />)}
      </section>

      {session && (
        <section className="mt-12">
          <AnnouncementSettingsForm initial={a} timezone={s.general.timezone} cloudConfigured={cloud} />
          <p className="mt-3 text-xs text-zinc-600">Scheduling: a scheduler pings <code className="text-zinc-400">/api/cron/tick</code> every few minutes (see README). Opening this page also checks the schedule.</p>
        </section>
      )}
    </>
  );
}
