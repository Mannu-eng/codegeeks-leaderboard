import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { one, query } from "./db";
import { SESSION_COOKIE, SessionPayload, verifySession } from "./session";

export function hashPassword(pw: string): string {
  const salt = randomBytes(16);
  const hash = scryptSync(pw, salt, 64, { N: 16384, r: 8, p: 1 });
  return `scrypt$${salt.toString("hex")}$${hash.toString("hex")}`;
}
const DUMMY = hashPassword("dummy-password-for-timing");
export function verifyPassword(pw: string, stored: string | null): boolean {
  const [scheme, saltHex, hashHex] = (stored ?? DUMMY).split("$");
  if (scheme !== "scrypt") return false;
  const expected = Buffer.from(hashHex, "hex");
  const actual = scryptSync(pw, Buffer.from(saltHex, "hex"), expected.length, { N: 16384, r: 8, p: 1 });
  return timingSafeEqual(actual, expected) && stored !== null;
}

/** Creates THE administrator from ADMIN_EMAIL / ADMIN_PASSWORD when the table is empty. The site supports exactly one editor. */
let seeded = false;
export async function ensureAdminSeed() {
  if (seeded) return;
  const [{ n }] = await query<{ n: number }>("select count(*)::int as n from admin_users");
  if (n === 0 && process.env.ADMIN_EMAIL && process.env.ADMIN_PASSWORD) {
    if (process.env.ADMIN_PASSWORD.length < 10) throw new Error("ADMIN_PASSWORD must be at least 10 characters");
    await query(
      `insert into admin_users (email, name, password_hash) values ($1,$2,$3) on conflict (email) do nothing`,
      [process.env.ADMIN_EMAIL.toLowerCase(), process.env.ADMIN_NAME || "Admin", hashPassword(process.env.ADMIN_PASSWORD)]
    );
  }
  seeded = true;
}

export async function findAdminByEmail(email: string) {
  await ensureAdminSeed();
  return one<{ id: number; email: string; name: string | null; password_hash: string }>(
    "select id, email, name, password_hash from admin_users where email = $1", [email.toLowerCase()]);
}

/** Server-side session lookup (also confirms the admin still exists). */
export async function getSession(): Promise<SessionPayload | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  const s = await verifySession(token);
  if (!s) return null;
  const row = await one("select 1 from admin_users where id = $1", [s.uid]);
  return row ? s : null;
}

/* Basic brute-force protection (per server instance). */
const attempts = new Map<string, { n: number; first: number }>();
export function loginThrottled(key: string): boolean {
  const a = attempts.get(key);
  if (!a) return false;
  if (Date.now() - a.first > 15 * 60_000) { attempts.delete(key); return false; }
  return a.n >= 5;
}
export function recordLoginFailure(key: string) {
  const a = attempts.get(key);
  if (!a || Date.now() - a.first > 15 * 60_000) attempts.set(key, { n: 1, first: Date.now() });
  else a.n++;
}
export function clearLoginFailures(key: string) { attempts.delete(key); }
