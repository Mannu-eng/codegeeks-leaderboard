/* End-to-end test of the registration → points → leaderboard → announcement flow (service layer, real Postgres engine via PGlite). */
process.env.PGLITE_DIR = "memory";
delete process.env.DATABASE_URL;

import assert from "node:assert/strict";
import { query } from "../src/lib/db";
import { addRegistration, awardPoints, createPartner, deleteRegistration, saveScoring, setRegistrationStatus, UserError, voidLedgerEntry } from "../src/lib/services";
import { loadData, overall, overviewStats, periodBoard, partnerProfile } from "../src/lib/leaderboard";
import { approveAnnouncement, buildMessage, generateAnnouncement, listAnnouncements, markPublished, runTick } from "../src/lib/announce";
import { getSettings } from "../src/lib/settings";
import { addDays, dayKey } from "../src/lib/time";

let passed = 0;
const ok = (name: string) => { passed++; console.log(`  ✓ ${name}`); };
const ADMIN = "tester@codegeeks";
const reg = (partnerId: number, n: number, extra: any = {}) =>
  addRegistration({ partnerId, participantName: `Student ${n}`, participantEmail: `s${partnerId}_${n}@mail.test`, verifyNow: true, ...extra }, ADMIN);
const pts = async (name: string) => (overall(await loadData()).find((r) => r.partner.name === name)!.points);
const regs = async (name: string) => (overall(await loadData()).find((r) => r.partner.name === name)!.registrations);

(async () => {
  console.log("Registration → leaderboard flow");
  const a = await createPartner({ name: "Alpha Coders" }, ADMIN);
  const b = await createPartner({ name: "Beta Builders", contactPerson: "Riya" }, ADMIN);
  const c = await createPartner({ name: "Gamma Guild" }, ADMIN);
  await assert.rejects(() => createPartner({ name: "alpha coders" }, ADMIN), UserError); ok("duplicate partner names are rejected (case-insensitive)");

  // pending registrations do not score
  const pending = await addRegistration({ partnerId: a.id, participantName: "Pending Person", participantEmail: "pending@mail.test", participantPhone: "+91 98765 43210" }, ADMIN);
  assert.equal(await pts("Alpha Coders"), 0); assert.equal(await regs("Alpha Coders"), 0); ok("pending registrations score nothing");

  // duplicate protection
  await assert.rejects(() => addRegistration({ partnerId: b.id, participantName: "Other", participantEmail: "PENDING@mail.test" }, ADMIN), /Duplicate/); ok("duplicate e-mail blocked across partners (case-insensitive)");
  await assert.rejects(() => addRegistration({ partnerId: b.id, participantName: "Other", participantEmail: "x@mail.test", participantPhone: "9876543210".padStart(12, "91") }, ADMIN), /Duplicate/); ok("duplicate phone blocked (formatting-insensitive)");

  // verify → 10 points
  await setRegistrationStatus(pending.id, "verified", ADMIN);
  assert.equal(await pts("Alpha Coders"), 10); assert.equal(await regs("Alpha Coders"), 1); ok("verifying a registration awards 10 points");
  await setRegistrationStatus(pending.id, "verified", ADMIN);
  assert.equal(await pts("Alpha Coders"), 10); ok("re-verifying is idempotent (no double points)");

  // milestone at 10
  for (let i = 2; i <= 10; i++) await reg(a.id, i);
  assert.equal(await regs("Alpha Coders"), 10);
  assert.equal(await pts("Alpha Coders"), 100 + 25); ok("10th verified registration adds the 25-point milestone exactly once");
  await reg(a.id, 11);
  assert.equal(await pts("Alpha Coders"), 110 + 25); ok("registration #11 adds only 10 points (no repeated milestone)");

  // rejecting drops count below milestone → bonus voided; re-verify restores once
  const rows = await query<any>("select id from registrations where partner_id=$1 and participant_email = $2", [a.id, `s${a.id}_11@mail.test`]);
  await setRegistrationStatus(rows[0].id, "rejected", ADMIN);
  assert.equal(await pts("Alpha Coders"), 125); ok("rejecting #11 removes its 10 points, milestone stays (count still 10)");
  const r10 = await query<any>("select id from registrations where partner_id=$1 and participant_email = $2", [a.id, `s${a.id}_10@mail.test`]);
  await setRegistrationStatus(r10[0].id, "rejected", ADMIN);
  assert.equal(await pts("Alpha Coders"), 90); ok("dropping below 10 voids the milestone bonus (9 × 10 = 90)");
  await setRegistrationStatus(r10[0].id, "verified", ADMIN);
  assert.equal(await pts("Alpha Coders"), 125);
  const active = await query<any>("select count(*)::int n from points_ledger where partner_id=$1 and kind='milestone' and voided_at is null", [a.id]);
  assert.equal(active[0].n, 1); ok("re-verifying restores the milestone — still only one active milestone row");
  const hist = await query<any>("select count(*)::int n from points_ledger where partner_id=$1 and voided_at is not null", [a.id]);
  assert.ok(hist[0].n >= 3); ok("voided entries are kept as history (nothing deleted)");

  // rejected participant may re-register? (rejected rows don't hold the e-mail)
  await assert.rejects(() => addRegistration({ partnerId: b.id, participantName: "Dup", participantEmail: `s${a.id}_2@mail.test` }, ADMIN), /Duplicate/);
  ok("verified participant cannot be registered again under another partner");

  // delete with audit
  await assert.rejects(() => deleteRegistration(r10[0].id, "", ADMIN), UserError); ok("deleting requires a reason");
  await deleteRegistration(r10[0].id, "Entered by mistake", ADMIN);
  assert.equal(await regs("Alpha Coders"), 9); assert.equal(await pts("Alpha Coders"), 90);
  const aud = await query<any>("select * from audit_log where action='registration.delete'");
  assert.equal(aud.length, 1); assert.equal(aud[0].details.reason, "Entered by mistake"); ok("delete is soft, voids points and writes an audit record");

  // awards
  await awardPoints({ partnerId: b.id, type: "campaignSuccess", reason: "Poster drive" }, ADMIN);
  await awardPoints({ partnerId: b.id, type: "campaignOutstanding", reason: "Best reach" }, ADMIN);
  assert.equal(await pts("Beta Builders"), 50); ok("campaign (20) + outstanding (30) points awarded");
  const adj = await awardPoints({ partnerId: b.id, type: "adjustment", points: -15, reason: "Correction" }, ADMIN);
  assert.equal(await pts("Beta Builders"), 35);
  await voidLedgerEntry(adj.id, "Undo correction", ADMIN);
  assert.equal(await pts("Beta Builders"), 50); ok("adjustments can be negative and voided");
  const mil = await query<any>("select id from points_ledger where kind='registration' limit 1");
  await assert.rejects(() => voidLedgerEntry(mil[0].id, "nope", ADMIN), UserError); ok("registration points cannot be voided directly");

  // config change: new milestone at 5 is awarded retroactively once
  const s = await getSettings();
  await saveScoring({ ...s.scoring, milestones: [{ count: 5, bonus: 7 }, ...s.scoring.milestones] }, ADMIN);
  await saveScoring({ ...s.scoring, milestones: [{ count: 5, bonus: 7 }, ...s.scoring.milestones] }, ADMIN);
  const alpha = await query<any>("select coalesce(sum(points),0)::int p from points_ledger where partner_id=$1 and voided_at is null", [a.id]);
  assert.equal(alpha[0].p, 90 + 7); ok("new 5-registration milestone awarded once (9 × 10 + 7), re-saving does not repeat it");

  // backdated registration → counted in the right day
  const d0 = await loadData();
  const yesterday = addDays(d0.today, -1);
  await addRegistration({ partnerId: c.id, participantName: "Backdated", participantEmail: "back@mail.test", verifyNow: true, registeredAt: `${yesterday}T10:00` }, ADMIN);
  const d1 = await loadData();
  assert.equal(periodBoard(d1, "daily", yesterday).rows.find((r) => r.partner.name === "Gamma Guild")?.points, 10);
  assert.equal(periodBoard(d1, "daily", d1.today).rows.find((r) => r.partner.name === "Gamma Guild"), undefined); ok("back-dated registrations land in the correct daily period");
  await assert.rejects(() => addRegistration({ partnerId: c.id, participantName: "Future", participantEmail: "future@mail.test", registeredAt: `${addDays(d0.today, 2)}T10:00` }, ADMIN), /future/); ok("future timestamps rejected");

  // leaderboard / stats / daily / weekly
  const d = await loadData();
  const board = overall(d);
  assert.deepEqual(board.map((r) => r.partner.name), ["Alpha Coders", "Beta Builders", "Gamma Guild"].sort((x, y) => board.find((r) => r.partner.name === y)!.points - board.find((r) => r.partner.name === x)!.points));
  assert.equal(board[0].partner.name, "Alpha Coders"); assert.equal(board[0].position, 1);
  const st = overviewStats(d);
  assert.equal(st.partners, 3); assert.equal(st.registrations, 9 + 1); assert.equal(st.top?.name, "Alpha Coders"); ok("overview stats computed from the database");
  const daily = periodBoard(d, "daily", d.today);
  assert.equal(daily.rows[0].partner.name, "Alpha Coders"); assert.ok(daily.rows.length >= 2); ok("daily board ranks today's points");
  const weekly = periodBoard(d, "weekly", d.thisWeek);
  assert.ok(weekly.rows.some((r) => r.partner.name === "Gamma Guild")); ok("weekly board aggregates the current week");
  const prof = partnerProfile(d, "alpha-coders")!;
  assert.equal(prof.registrations, 9); assert.equal(prof.history.length, 14); assert.ok(prof.milestones.find((m) => m.count === 5)?.achievedAt); ok("partner profile: totals, milestones and 14-day rank history");

  // announcements
  const msg = buildMessage(d, "daily", d.today);
  assert.match(msg, /CODEGEEKS COMMUNITY PARTNER CHAMPIONSHIP/); assert.match(msg, /🥇 1\. Alpha Coders — \d+ Points/); assert.match(msg, /— Team CodeGeeks/); ok("daily message follows the specified format");
  console.log("\n" + msg.split("\n").map((l) => "    │ " + l).join("\n") + "\n");
  const settings = await getSettings();
  await query(`insert into settings (key, value) values ('announcements', $1::jsonb) on conflict (key) do update set value = excluded.value`, [JSON.stringify({ ...settings.announcements, dailyTime: "00:00", weeklyTime: "00:00", weeklyDay: new Date().getUTCDay() })]);
  const t1 = await runTick(); const t2 = await runTick();
  assert.ok(t1.some((x) => x.kind === "daily" && x.created)); assert.ok(t2.every((x) => !x.created)); ok("scheduler creates the daily draft once and is idempotent");
  const list = await listAnnouncements();
  assert.ok(list.every((x: any) => x.status === "draft")); ok("generated announcements wait for approval (draft)");
  await assert.rejects(() => markPublished(list[0].id, ADMIN, "manual"), /Approve/); ok("cannot publish before approval");
  await approveAnnouncement(list[0].id, ADMIN); await markPublished(list[0].id, ADMIN, "manual");
  await assert.rejects(() => generateAnnouncement(list[0].kind, list[0].period_key, ADMIN), /already published/); ok("approve → publish workflow; published messages are locked");

  const audits = await query<any>("select count(*)::int n from audit_log"); assert.ok(audits[0].n > 15); ok(`audit log captured ${audits[0].n} actions`);
  console.log(`\nAll ${passed} checks passed.`);
  process.exit(0);
})().catch((e) => { console.error("\n✗ FAILED:", e); process.exit(1); });
