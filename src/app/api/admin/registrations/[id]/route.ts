import { z } from "zod";
import { admin, body, json } from "@/lib/api";
import { deleteRegistration, setRegistrationStatus } from "@/lib/services";
export const dynamic = "force-dynamic";

export const PATCH = admin<{ params: Promise<{ id: string }> }>(async (req, s, ctx) => {
  const { id } = await ctx.params;
  const { status } = await body(req, z.object({ status: z.enum(["verified", "rejected", "pending"]) }));
  await setRegistrationStatus(Number(id), status, s.email);
  return json({ ok: true });
});
export const DELETE = admin<{ params: Promise<{ id: string }> }>(async (req, s, ctx) => {
  const { id } = await ctx.params;
  const { reason } = await body(req, z.object({ reason: z.string().trim().min(3, "A reason is required").max(300) }));
  await deleteRegistration(Number(id), reason, s.email);
  return json({ ok: true });
});
