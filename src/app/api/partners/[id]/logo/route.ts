import { NextRequest } from "next/server";
import { one } from "@/lib/db";
export const dynamic = "force-dynamic";

export async function GET(_req: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const n = Number(id);
  if (!Number.isInteger(n)) return new Response("Not found", { status: 404 });
  const row = await one<{ logo_mime: string; logo_data: string }>("select logo_mime, logo_data from partners where id = $1 and logo_data is not null", [n]);
  if (!row) return new Response("Not found", { status: 404 });
  return new Response(Buffer.from(row.logo_data, "base64"), {
    headers: {
      "Content-Type": row.logo_mime,
      "Cache-Control": "public, max-age=300",
      // user-supplied SVG must never execute scripts if opened directly
      "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; sandbox",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
