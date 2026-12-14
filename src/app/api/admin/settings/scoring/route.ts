import { admin, body, json } from "@/lib/api";
import { scoringSchema } from "@/lib/validation";
import { saveScoring } from "@/lib/services";
export const dynamic = "force-dynamic";
export const PUT = admin(async (req, s) => {
  await saveScoring(await body(req, scoringSchema), s.email);
  return json({ ok: true });
});
