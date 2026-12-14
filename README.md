# CodeGeeks Community Partner Leaderboard

A public, F1-inspired championship leaderboard for CodeGeeks Community Partners (CPs), with one-editor admin access and a WhatsApp announcement workflow.

**Stack:** Next.js 15 (App Router) · React 19 · Tailwind CSS · Recharts · PostgreSQL (Supabase or any Postgres) · deployable on Vercel.

## Who can see and who can edit

| | Access |
|---|---|
| Leaderboards, daily/weekly boards, partner profiles, analytics, posted announcements | **Anyone with the link** (read-only, no sign-in) |
| Everything that changes data (partners, registrations, points, scoring, announcements, exports) | **One administrator** — the account created from `ADMIN_EMAIL` / `ADMIN_PASSWORD`. There is no sign-up and no way to add more editors from the website. |

Public pages never show participant e-mails/phones (names are shortened on profiles). Admin routes are protected twice: by middleware and again inside every API handler; writes also check the request origin.

## Pages

`/` Championship overview · `/leaderboard` full standings (search, filter, sort, pagination, animated moves) · `/daily` and `/weekly` Top 5 (browse past days/weeks) · `/partners`, `/partners/[slug]` profiles · `/analytics` · `/announcements` Announcement Centre · `/admin` control room (partners, registrations, points, scoring, audit log, settings, CSV exports).

## Run it locally (2 minutes)

```bash
npm install
cp .env.example .env.local      # set ADMIN_EMAIL, ADMIN_PASSWORD (10+ chars) and SESSION_SECRET
npm run db:seed                 # optional: loads clearly-labelled SAMPLE data
npm run dev                     # http://localhost:3000   (admin: /admin/login)
```
Without `DATABASE_URL` the app uses an embedded Postgres (PGlite, stored in `./.data`) — **local development only**. In production it refuses to start without `DATABASE_URL`.

## Deploy to Vercel (step by step)

1. **Database (Supabase, free tier is fine).** Create a project → *Project Settings → Database → Connection string → Transaction pooler* (port **6543**). Copy it and put your database password in. Use this pooler string, not the direct one — serverless functions open many short connections.
2. **Code on GitHub.** Create a (private) repo and push this folder. `.env*` files and `.data` are git-ignored.
3. **Vercel.** *Add New → Project →* import the repo (framework: Next.js, defaults are right). Before the first deploy add these **Environment Variables**:

   | Variable | Value |
   |---|---|
   | `DATABASE_URL` | the Supabase pooler string from step 1 |
   | `SESSION_SECRET` | `openssl rand -base64 48` (32+ chars) |
   | `ADMIN_EMAIL` | the one editor’s e-mail |
   | `ADMIN_PASSWORD` | a strong password (10+ chars) — change it after first sign-in |
   | `ADMIN_NAME` | display name (optional) |
   | `CRON_SECRET` | another random string (for the scheduler, below) |
   | `SITE_URL` | your public URL, e.g. `https://cg-leaderboard.vercel.app` (adds a standings link to WhatsApp messages; optional) |

4. **Deploy.** On first request the app creates all tables itself (the same SQL is in `db/schema.sql` if you prefer to paste it into Supabase’s SQL editor) and creates the administrator.
5. Open `https://<your-app>/admin/login`, sign in, then **Settings → Change my password**. Check **Announcement Centre → settings** (timezone defaults to `Asia/Kolkata`, daily 21:00, weekly Sunday 20:00).
6. *(Optional)* load sample data to look around: run `DATABASE_URL="…" npm run db:seed` on your computer, and remove it later in **Admin → Settings → Remove sample data**. Sample rows are flagged and a banner is shown on the public site while they exist.
7. **Scheduler.** Vercel’s free plan only allows daily cron, so use the included GitHub Action (`.github/workflows/announcement-tick.yml`): in the GitHub repo add secrets `SITE_URL` and `CRON_SECRET` (same value as in Vercel). It pings `/api/cron/tick` every ~10 minutes; the endpoint is idempotent and only creates each day’s/week’s draft once. (On Vercel Pro you can instead add a `crons` entry in `vercel.json` for `/api/cron/tick`.) Opening the Announcement Centre also runs the check.

### Changing the editor later
The site supports exactly one editor. To hand over: in Supabase → Table editor → `admin_users`, delete the row; set `ADMIN_EMAIL` / `ADMIN_PASSWORD` in Vercel to the new person; redeploy and open the site once — the new account is created. (Or just change the password in Settings and share it.)

## WhatsApp announcements — what is and isn’t possible

You asked for the message to go **only** to the announcement group of the CodeGeeks WhatsApp Community. Honest constraints:

* A group/community **invite link only lets people join** — it gives no permission to post.
* WhatsApp’s official Business Cloud API has **no API for Communities**, and its Groups API only works with groups *created through the API* (max 8 members); an existing community’s announcement group can’t be adopted. Unofficial “WhatsApp Web” bots can post to any group but violate WhatsApp’s terms and get numbers banned, so they are deliberately not used here.

So the workflow is automatic up to the last tap:

1. At the configured time the scheduler **generates the Daily / Weekly Top 5 message** (exact format from the brief) as a draft.
2. In **Announcement Centre** you preview it (WhatsApp-style bubble), edit if needed, “Refresh with latest data”, and **Approve**.
3. **Copy message**, or **Open in WhatsApp** (pre-filled share) → choose the *Announcements* group → send. Nothing goes to the community’s other groups because you pick the one chat.
4. Tap **“I’ve posted it”** to record it (published messages are locked and appear on the public Announcement Centre).

Settings: community invite link (pre-filled with yours), optional direct announcement-group link, group name, daily time, weekly day/time, timezone, approval required (on by default).
Optional: if you ever run a Business-API-created group, set `WHATSAPP_TOKEN`, `WHATSAPP_PHONE_NUMBER_ID`, `WHATSAPP_GROUP_ID` and choose “WhatsApp Business API” as the delivery method. This path is implemented from Meta’s documentation but **untested** here (needs a verified business account), and it cannot target the community announcement group.

## How scoring works

* Only **verified** registrations score (10 pts each by default). Pending/rejected ones don’t.
* Milestones (10 → +25, 25 → +50, 50 → +100) are one-time bonuses. If a rejection drops a partner below a milestone the bonus is voided; re-crossing it re-awards it once — never double.
* Campaign (+20) and outstanding-performance (+30) points, bonuses and (negative) adjustments are recorded by the admin with a reason.
* **Duplicates:** one live registration per participant e-mail *and* per phone number across all partners (enforced by unique indexes, not just checks).
* Everything is an append-only **points ledger**; voiding keeps history. Deleting a registration is a soft delete requiring a reason, and writes an **audit-log** record (as do all important admin actions).
* Points count on the day the registration was **verified** (or its registration time when added already-verified/back-dated). Days run midnight–midnight and weeks Monday–Sunday in the configured timezone; boards “reset” by definition — history stays queryable via the ◀ ▶ controls.
* Position arrows compare today’s standing with the standing at the start of today. “Active” partners = at least one verified registration in the last 7 days.
* Changing point values only affects future awards; newly added milestones are awarded once to partners who already passed them.

## Exports
Admin → CSV exports for leaderboard, registrations, points ledger and audit log (UTF-8 with BOM, opens directly in Excel; formula-injection safe).

## Tests
`npm run test:flow` runs 31 checks of the registration → points → leaderboard → announcement flow against a real Postgres engine (PGlite): duplicate blocking, milestone-once, reject/re-verify, delete + audit, back-dating, scheduler idempotency, approval gating.

## Customising
Brand colours are in `tailwind.config.ts` (`brand` = #2F6BFF is a placeholder — set it to the official CodeGeeks blue). Logos are stored in the database (≤300 KB each), so no file storage is needed on Vercel.

## Known limitations
* Login rate-limiting is per server instance (best effort); use a strong password.
* Live updates are near-real-time: pages re-fetch every 30 s while open.
* Participant data entry is manual (admin adds records). There is no public registration form or import yet.
