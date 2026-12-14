import { admin, body, json } from "@/lib/api";
import { announcementSettingsSchema } from "@/lib/validation";
import { saveAnnouncementSettings } from "@/lib/services";
export const dynamic = "force-dynamic";
export const PUT = admin(async (req, s) => {
  await saveAnnouncementSettings(await body(req, announcementSettingsSchema), s.email);
  return json({ ok: true });
});
