import { z } from "zod";
import { admin, body, json } from "@/lib/api";
import { generateAnnouncement, runTick } from "@/lib/announce";
import { getSettings } from "@/lib/settings";
import { dayKey, isValidKey, weekKey } from "@/lib/time";
export const dynamic = "force-dynamic";

// POST { kind, key? } → generate (or refresh) the draft for a period. POST { tick: true } → run the scheduler now.
export const POST = admin(async (req, s) => {
  const { kind, key, tick } = await body(req, z.object({ kind: z.enum(["daily", "weekly"]).optional(), key: z.string().optional(), tick: z.boolean().optional() }));
  if (tick) return json({ generated: await runTick() });
  if (!kind) return json({ error: "kind is required" }, 400);
  const tz = (await getSettings()).general.timezone;
  const k = isValidKey(key) ? key : kind === "daily" ? dayKey(new Date(), tz) : weekKey(new Date(), tz);
  return json(await generateAnnouncement(kind, k, s.email), 201);
});
