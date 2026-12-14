import { admin, json } from "@/lib/api";
import { generateAnnouncement } from "@/lib/announce";
import { one } from "@/lib/db";
export const dynamic = "force-dynamic";
export const POST = admin<{ params: Promise<{ id: string }> }>(async (_req, s, ctx) => {
  const { id } = await ctx.params;
  const a = await one<any>("select kind, period_key from announcements where id=$1", [Number(id)]);
  if (!a) return json({ error: "Not found" }, 404);
  await generateAnnouncement(a.kind, a.period_key, s.email);
  return json({ ok: true });
});
