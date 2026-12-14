import { NextRequest } from "next/server";
import { z } from "zod";
import { json, errorResponse, body } from "@/lib/api";
import { clearLoginFailures, findAdminByEmail, loginThrottled, recordLoginFailure, verifyPassword } from "@/lib/auth";
import { SESSION_COOKIE, SESSION_TTL_SECONDS, signSession } from "@/lib/session";
import { audit } from "@/lib/audit";

export const dynamic = "force-dynamic";
const schema = z.object({ email: z.string().trim().toLowerCase().email(), password: z.string().min(1).max(200) });

export async function POST(req: NextRequest) {
  try {
    const { email, password } = await body(req, schema);
    const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
    const key = `${ip}|${email}`;
    if (loginThrottled(key)) return json({ error: "Too many attempts. Try again in 15 minutes." }, 429);
    const admin = await findAdminByEmail(email);
    const ok = verifyPassword(password, admin?.password_hash ?? null);
    if (!admin || !ok) {
      recordLoginFailure(key);
      await audit(null, email, "auth.login_failed", "admin", undefined, { ip });
      return json({ error: "Incorrect e-mail or password" }, 401);
    }
    clearLoginFailures(key);
    const token = await signSession({ uid: admin.id, email: admin.email, name: admin.name ?? "" });
    await audit(null, admin.email, "auth.login", "admin", admin.id);
    const res = json({ ok: true });
    res.cookies.set(SESSION_COOKIE, token, {
      httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: SESSION_TTL_SECONDS,
    });
    return res;
  } catch (e) { return errorResponse(e); }
}
