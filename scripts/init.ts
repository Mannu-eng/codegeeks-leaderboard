/* Applies the schema and creates the first admin from ADMIN_EMAIL / ADMIN_PASSWORD. Safe to run repeatedly. */
import { ensureAdminSeed } from "../src/lib/auth";
import { getDb, query } from "../src/lib/db";
(async () => {
  await getDb();
  await ensureAdminSeed();
  const [{ n }] = await query<{ n: number }>("select count(*)::int as n from admin_users");
  console.log(`Schema ready. Administrators: ${n}${n === 0 ? " (set ADMIN_EMAIL and ADMIN_PASSWORD, then re-run)" : ""}`);
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
