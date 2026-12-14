/* Loads clearly-labelled SAMPLE data for testing (partners flagged is_sample). Remove it any time from Admin → Settings. */
import { query, tx } from "../src/lib/db";
import { getSettings } from "../src/lib/settings";
import { syncPartner } from "../src/lib/scoring";
import { slugify } from "../src/lib/validation";

const NAMES = ["Apex Coders Club", "Vertex Dev Society", "Nova Tech Chapter", "Pixel & Pipeline", "Quantum Quorum", "Byte Brigade", "Circuit Collective", "Delta Devs", "Ember Engineers", "Fusion Forge", "Helix Hackers", "Ion Innovators"];
const FIRST = ["Aarav", "Diya", "Kabir", "Meera", "Rohan", "Ananya", "Vihaan", "Ishita", "Arjun", "Saanvi", "Reyansh", "Tara", "Neel", "Kiara", "Yash", "Anika"];
const LAST = ["Sharma", "Verma", "Gupta", "Iyer", "Nair", "Singh", "Kapoor", "Mehta", "Reddy", "Das", "Khanna", "Bose"];

// deterministic PRNG so the sample data is reproducible
let seed = 20261213;
const rnd = () => ((seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296);

(async () => {
  const [{ n }] = await query<{ n: number }>("select count(*)::int as n from partners");
  if (n > 0 && !process.argv.includes("--force")) { console.log(`Database already has ${n} partner(s); skipping (use --force to add sample data anyway).`); process.exit(0); }
  const cfg = (await getSettings()).scoring;
  const now = Date.now();
  let counter = 0;
  await tx(async (q) => {
    for (let i = 0; i < NAMES.length; i++) {
      const [p] = await q.query<{ id: number }>(
        `insert into partners (slug, name, contact_person, contact_email, is_sample, created_at) values ($1,$2,$3,$4,true, now() - interval '30 days') on conflict do nothing returning id`,
        [slugify(NAMES[i]), NAMES[i], `${FIRST[(i * 3) % FIRST.length]} ${LAST[i % LAST.length]}`, `contact${i + 1}@example.test`]);
      if (!p) continue;
      const strength = 1.6 - i * 0.11; // earlier partners are stronger
      for (let day = 27; day >= 0; day--) {
        const k = Math.floor(rnd() * 3 * strength * (day < 7 ? 1.4 : 1) + (rnd() < 0.35 ? 1 : 0));
        for (let j = 0; j < k; j++) {
          counter++;
          const at = new Date(now - day * 86400_000 - Math.floor(rnd() * 12 * 3600_000) - 600_000);
          if (+at > now) continue;
          await q.query(
            `insert into registrations (partner_id, participant_name, participant_email, status, registered_at, verified_at, verified_by, is_sample)
             values ($1,$2,$3,'verified',$4,$4,'sample-seed',true)`,
            [p.id, `${FIRST[counter % FIRST.length]} ${LAST[(counter * 7) % LAST.length]}`, `sample.${counter}@example.test`, at]);
        }
      }
      if (i < 4) await q.query(`insert into points_ledger (partner_id, points, kind, reason, created_by, earned_at, is_sample) values ($1,$2,'campaign','Successful promotional campaign: sample campaign','sample-seed',now() - interval '3 days',true)`, [p.id, cfg.campaignSuccess]);
      if (i === 0) await q.query(`insert into points_ledger (partner_id, points, kind, reason, created_by, earned_at, is_sample) values ($1,$2,'bonus','Outstanding promotional performance: sample bonus','sample-seed',now() - interval '2 days',true)`, [p.id, cfg.campaignOutstanding]);
      // A few pending registrations to demonstrate the verification queue
      if (i % 4 === 1) { counter++; await q.query(`insert into registrations (partner_id, participant_name, participant_email, status, registered_at, is_sample) values ($1,$2,$3,'pending',now() - interval '20 minutes',true)`, [p.id, `${FIRST[counter % FIRST.length]} ${LAST[counter % LAST.length]}`, `sample.${counter}@example.test`]); }
      await syncPartner(q, p.id, cfg, "sample-seed");
    }
  });
  const [{ regs }] = await query<{ regs: number }>("select count(*)::int as regs from registrations where is_sample");
  console.log(`Loaded ${NAMES.length} sample partners and ${regs} sample registrations.`);
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
