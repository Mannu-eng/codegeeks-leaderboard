// Edge-safe (used by middleware). No Node-only imports here.
import { SignJWT, jwtVerify } from "jose";

export const SESSION_COOKIE = "cg_admin";
export const SESSION_TTL_SECONDS = 60 * 60 * 12; // 12 hours

export interface SessionPayload { uid: number; email: string; name: string }

function secret(): Uint8Array | null {
  const s = process.env.SESSION_SECRET;
  if (s && s.length >= 32) return new TextEncoder().encode(s);
  if (process.env.NODE_ENV !== "production") return new TextEncoder().encode("dev-only-secret-do-not-use-in-production-0123456789");
  return null; // production without a proper secret → nobody can sign in
}

export async function signSession(p: SessionPayload): Promise<string> {
  const k = secret();
  if (!k) throw new Error("SESSION_SECRET must be set (>= 32 characters) in production");
  return new SignJWT({ ...p }).setProtectedHeader({ alg: "HS256" }).setIssuedAt().setExpirationTime(`${SESSION_TTL_SECONDS}s`).sign(k);
}

export async function verifySession(token?: string | null): Promise<SessionPayload | null> {
  const k = secret();
  if (!token || !k) return null;
  try {
    const { payload } = await jwtVerify(token, k, { algorithms: ["HS256"] });
    return { uid: Number(payload.uid), email: String(payload.email), name: String(payload.name ?? "") };
  } catch {
    return null;
  }
}
