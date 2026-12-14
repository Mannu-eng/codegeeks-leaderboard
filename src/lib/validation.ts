import { z } from "zod";

const emptyToNull = (v: unknown) => (typeof v === "string" && v.trim() === "" ? null : v);
const optText = (max: number) => z.preprocess(emptyToNull, z.string().trim().max(max).nullable().optional());

export const partnerSchema = z.object({
  name: z.string().trim().min(2, "Name is too short").max(80),
  contactPerson: optText(80),
  contactEmail: z.preprocess(emptyToNull, z.string().trim().email("Invalid contact e-mail").max(120).nullable().optional()),
  contactPhone: optText(30),
  status: z.enum(["active", "inactive"]).optional(),
  // data URL or null; validated separately
  logoDataUrl: z.string().nullable().optional(),
  removeLogo: z.boolean().optional(),
});

export const registrationSchema = z.object({
  partnerId: z.coerce.number().int().positive(),
  participantName: z.string().trim().min(2, "Participant name is required").max(100),
  participantEmail: z.string().trim().toLowerCase().email("Invalid participant e-mail").max(160),
  participantPhone: z.preprocess(
    emptyToNull,
    z.string().trim().max(30).regex(/^[0-9+()\-\s]{7,30}$/, "Invalid phone number").nullable().optional()
  ),
  registeredAt: z.preprocess(emptyToNull, z.string().nullable().optional()), // datetime-local, interpreted in the configured timezone
  notes: optText(300),
  verifyNow: z.boolean().optional(),
});

export const awardSchema = z.object({
  partnerId: z.coerce.number().int().positive(),
  type: z.enum(["campaignSuccess", "campaignOutstanding", "bonus", "adjustment"]),
  points: z.coerce.number().int().min(-100000).max(100000).optional(),
  reason: z.string().trim().min(3, "Please give a reason").max(200),
});

export const scoringSchema = z.object({
  registration: z.coerce.number().int().min(0).max(10000),
  campaignSuccess: z.coerce.number().int().min(0).max(10000),
  campaignOutstanding: z.coerce.number().int().min(0).max(10000),
  milestones: z
    .array(z.object({ count: z.coerce.number().int().min(1).max(100000), bonus: z.coerce.number().int().min(0).max(100000) }))
    .max(12)
    .refine((a) => new Set(a.map((m) => m.count)).size === a.length, "Milestone thresholds must be unique"),
});

const hhmm = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Use HH:mm (24-hour)");
export const announcementSettingsSchema = z.object({
  communityLink: z.preprocess(emptyToNull, z.string().trim().url().max(300).nullable()).transform((v) => v ?? ""),
  groupLink: z.preprocess(emptyToNull, z.string().trim().url().max(300).nullable().optional()).transform((v) => v ?? ""),
  announcementGroupName: z.string().trim().min(1).max(80),
  dailyEnabled: z.boolean(),
  dailyTime: hhmm,
  weeklyEnabled: z.boolean(),
  weeklyDay: z.coerce.number().int().min(0).max(6),
  weeklyTime: hhmm,
  requireApproval: z.boolean(),
  delivery: z.enum(["manual", "cloud_api"]),
  timezone: z.string().refine((tz) => {
    try { new Intl.DateTimeFormat("en", { timeZone: tz }); return true; } catch { return false; }
  }, "Unknown timezone"),
});

export function slugify(s: string): string {
  return s.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60) || "partner";
}

export const MAX_LOGO_BYTES = 300 * 1024;
export function parseLogo(dataUrl: string): { mime: string; data: string } {
  const m = /^data:(image\/(?:png|jpeg|webp|svg\+xml));base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
  if (!m) throw new Error("Logo must be a PNG, JPG, WebP or SVG image");
  const bytes = Math.floor((m[2].length * 3) / 4);
  if (bytes > MAX_LOGO_BYTES) throw new Error("Logo must be 300 KB or smaller");
  return { mime: m[1], data: m[2] };
}
