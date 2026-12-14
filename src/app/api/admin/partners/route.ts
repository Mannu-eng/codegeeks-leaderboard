import { admin, body, json } from "@/lib/api";
import { partnerSchema } from "@/lib/validation";
import { createPartner } from "@/lib/services";
export const dynamic = "force-dynamic";
export const POST = admin(async (req, s) => json(await createPartner(await body(req, partnerSchema), s.email), 201));
