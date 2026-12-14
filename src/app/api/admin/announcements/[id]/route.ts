import { z } from "zod";
import { admin, body, json } from "@/lib/api";
import { editAnnouncement } from "@/lib/announce";
export const dynamic = "force-dynamic";
export const PUT = admin<{ params: Promise<{ id: string }> }>(async (req, s, ctx) => {
  const { id } = await ctx.params;
  const { message } = await body(req, z.object({ message: z.string().min(10).max(4000) }));
  await editAnnouncement(Number(id), message, s.email);
  return json({ ok: true });
});
