import { NextRequest } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { json, errorResponse } from "@/lib/api";
import { runTick } from "@/lib/announce";
export const dynamic = "force-dynamic";
export const maxDuration = 30;

function authorised(req: NextRequest): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  const given = (req.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
  const a = Buffer.from(given), b = Buffer.from(secret);
  return a.length === b.length && timingSafeEqual(a, b);
}

// Idempotent: safe to call every few minutes from Vercel Cron, GitHub Actions or any pinger.
export async function GET(req: NextRequest) {
  if (!authorised(req)) return json({ error: "Not authorised" }, 401);
  try { return json({ ok: true, generated: await runTick() }); } catch (e) { return errorResponse(e); }
}
