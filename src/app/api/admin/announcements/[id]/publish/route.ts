import { admin, json } from "@/lib/api";
import { markPublished } from "@/lib/announce";

export const dynamic = "force-dynamic";
export const POST = admin<{ params: Promise<{ id: string }> }>(async (_req, s, ctx) => {
  const { id } = await ctx.params;
  await markPublished(Number(id), s.email, "manual");
  return json({ ok: true });
});
