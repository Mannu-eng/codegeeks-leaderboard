import { admin, body, json } from "@/lib/api";
import { awardSchema } from "@/lib/validation";
import { awardPoints } from "@/lib/services";
export const dynamic = "force-dynamic";
export const POST = admin(async (req, s) => json(await awardPoints(await body(req, awardSchema), s.email), 201));
