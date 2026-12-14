import { admin, body, json } from "@/lib/api";
import { registrationSchema } from "@/lib/validation";
import { addRegistration } from "@/lib/services";
export const dynamic = "force-dynamic";
export const POST = admin(async (req, s) => json(await addRegistration(await body(req, registrationSchema), s.email), 201));
