import { z } from "zod";
import { admin, body, json } from "@/lib/api";
import { voidLedgerEntry } from "@/lib/services";
export const dynamic = "force-dynamic";
export const POST = admin<{ params: Promise<{ id: string }> }>(async (req, s, ctx) => {
  const { id } = await ctx.params;
  const { reason } = await body(req, z.object({ reason: z.string().trim().min(3).max(200) }));
  await voidLedgerEntry(Number(id), reason, s.email);
  return json({ ok: true });
});
