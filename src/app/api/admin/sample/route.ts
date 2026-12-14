import { admin, json } from "@/lib/api";
import { clearSampleData } from "@/lib/services";
export const dynamic = "force-dynamic";
export const DELETE = admin(async (_req, s) => json({ removed: await clearSampleData(s.email) }));
