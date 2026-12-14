import { query, Queryable } from "./db";

export interface ScoringConfig {
  registration: number;
  milestones: { count: number; bonus: number }[];
  campaignSuccess: number;
  campaignOutstanding: number;
}
export interface AnnouncementConfig {
  communityLink: string;
  announcementGroupName: string;
  groupLink: string; // optional direct link to the announcement group, if the admin has one
  dailyEnabled: boolean;
  dailyTime: string; // HH:mm in the configured timezone
  weeklyEnabled: boolean;
  weeklyDay: number; // 0 = Sunday … 6 = Saturday
  weeklyTime: string;
  requireApproval: boolean;
  delivery: "manual" | "cloud_api";
}
export interface GeneralConfig {
  timezone: string;
}
export interface Settings {
  scoring: ScoringConfig;
  announcements: AnnouncementConfig;
  general: GeneralConfig;
}

export const DEFAULT_SETTINGS: Settings = {
  scoring: {
    registration: 10,
    milestones: [
      { count: 10, bonus: 25 },
      { count: 25, bonus: 50 },
      { count: 50, bonus: 100 },
    ],
    campaignSuccess: 20,
    campaignOutstanding: 30,
  },
  announcements: {
    communityLink: "https://chat.whatsapp.com/EjO2dkhhzfH5kCfxePjDPe",
    announcementGroupName: "Announcements",
    groupLink: "",
    dailyEnabled: true,
    dailyTime: "21:00",
    weeklyEnabled: true,
    weeklyDay: 0,
    weeklyTime: "20:00",
    requireApproval: true,
    delivery: "manual",
  },
  general: { timezone: "Asia/Kolkata" },
};

export async function getSettings(q?: Queryable): Promise<Settings> {
  const rows = q
    ? await q.query<{ key: string; value: any }>("select key, value from settings")
    : await query<{ key: string; value: any }>("select key, value from settings");
  const out: Settings = structuredClone(DEFAULT_SETTINGS);
  for (const r of rows) {
    if (r.key === "scoring") out.scoring = { ...out.scoring, ...r.value };
    if (r.key === "announcements") out.announcements = { ...out.announcements, ...r.value };
    if (r.key === "general") out.general = { ...out.general, ...r.value };
  }
  out.scoring.milestones = [...out.scoring.milestones].sort((a, b) => a.count - b.count);
  return out;
}

export async function saveSetting<K extends keyof Settings>(q: Queryable, key: K, value: Settings[K]) {
  await q.query(
    `insert into settings (key, value, updated_at) values ($1, $2::jsonb, now())
     on conflict (key) do update set value = excluded.value, updated_at = now()`,
    [key, JSON.stringify(value)]
  );
}
