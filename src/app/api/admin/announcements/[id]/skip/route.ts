import { admin, json } from "@/lib/api";
import { skipAnnouncement } from "@/lib/announce";

export const dynamic = "force-dynamic";
export const POST = admin<{ params: Promise<{ id: string }> }>(async (_req, s, ctx) => {
  const { id } = await ctx.params;
  await skipAnnouncement(Number(id), s.email);
  return json({ ok: true });
});
