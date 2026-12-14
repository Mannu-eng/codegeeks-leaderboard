import { admin, body, json } from "@/lib/api";
import { partnerSchema } from "@/lib/validation";
import { updatePartner } from "@/lib/services";
export const dynamic = "force-dynamic";
export const PUT = admin<{ params: Promise<{ id: string }> }>(async (req, s, ctx) => {
  const { id } = await ctx.params;
  await updatePartner(Number(id), await body(req, partnerSchema), s.email);
  return json({ ok: true });
});
