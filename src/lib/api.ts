import { NextRequest, NextResponse } from "next/server";
import { ZodError } from "zod";
import { getSession } from "./auth";
import { UserError } from "./services";
import type { SessionPayload } from "./session";

export function json(data: unknown, init?: number | ResponseInit) {
  return NextResponse.json(data, typeof init === "number" ? { status: init } : init);
}

/** Wraps an admin-only API handler: authentication, same-origin check for writes, validation + error mapping. */
export function admin<C = any>(fn: (req: NextRequest, session: SessionPayload, ctx: C) => Promise<Response>) {
  return async (req: NextRequest, ctx: C) => {
    try {
      const session = await getSession();
      if (!session) return json({ error: "Not authorised" }, 401);
      if (!["GET", "HEAD"].includes(req.method)) {
        const origin = req.headers.get("origin");
        if (origin && new URL(origin).host !== req.headers.get("host")) return json({ error: "Cross-origin request blocked" }, 403);
      }
      return await fn(req, session, ctx);
    } catch (e) {
      return errorResponse(e);
    }
  };
}

export function errorResponse(e: unknown) {
  if (e instanceof ZodError) return json({ error: e.issues[0]?.message ?? "Invalid input", field: e.issues[0]?.path?.join(".") }, 400);
  if (e instanceof UserError) return json({ error: e.message }, e.status);
  if (e instanceof Error && /Logo must be/.test(e.message)) return json({ error: e.message }, 400);
  console.error(e);
  return json({ error: "Something went wrong. Please try again." }, 500);
}

export async function body<T>(req: NextRequest, schema: { parse: (v: unknown) => T }): Promise<T> {
  let raw: unknown;
  try { raw = await req.json(); } catch { throw new UserError("Invalid JSON body"); }
  return schema.parse(raw);
}
