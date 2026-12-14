/** Timezone-aware day/week helpers. All leaderboard periods use the configured timezone (default Asia/Kolkata). Weeks start on Monday. */

export function zonedParts(d: Date, tz: string) {
  const f = new Intl.DateTimeFormat("en-GB", {
    timeZone: tz, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", second: "2-digit", weekday: "short",
  });
  const p: Record<string, string> = {};
  for (const part of f.formatToParts(d)) p[part.type] = part.value;
  const wk = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(p.weekday);
  return { y: +p.year, m: +p.month, d: +p.day, hh: +p.hour, mm: +p.minute, ss: +p.second, weekday: wk };
}

const pad = (n: number) => String(n).padStart(2, "0");

export function dayKey(d: Date, tz: string): string {
  const p = zonedParts(d, tz);
  return `${p.y}-${pad(p.m)}-${pad(p.d)}`;
}

export function addDays(key: string, n: number): string {
  const [y, m, d] = key.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + n));
  return `${dt.getUTCFullYear()}-${pad(dt.getUTCMonth() + 1)}-${pad(dt.getUTCDate())}`;
}

/** Monday of the week containing the given day key. */
export function weekStartKey(key: string): string {
  const [y, m, d] = key.split("-").map(Number);
  const dow = new Date(Date.UTC(y, m - 1, d)).getUTCDay(); // 0=Sun
  return addDays(key, -((dow + 6) % 7));
}

export function weekKey(d: Date, tz: string): string {
  return weekStartKey(dayKey(d, tz));
}

/** The instant at which local midnight of `key` occurs in `tz`. */
export function startOfDay(key: string, tz: string): Date {
  const [y, m, d] = key.split("-").map(Number);
  const guess = Date.UTC(y, m - 1, d, 0, 0, 0);
  // Offset of tz at (approximately) that instant, refined once to handle DST edges.
  let t = guess;
  for (let i = 0; i < 2; i++) {
    const p = zonedParts(new Date(t), tz);
    const asUtc = Date.UTC(p.y, p.m - 1, p.d, p.hh, p.mm, p.ss);
    t = t - (asUtc - guess);
  }
  return new Date(t);
}

export function isValidKey(k: string | undefined | null): k is string {
  return !!k && /^\d{4}-\d{2}-\d{2}$/.test(k) && !Number.isNaN(Date.parse(k));
}

export function fmtDayLong(key: string): string {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("en-GB", { timeZone: "UTC", weekday: "short", day: "numeric", month: "short", year: "numeric" });
}
export function fmtDayShort(key: string): string {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("en-GB", { timeZone: "UTC", day: "numeric", month: "short" });
}
export function fmtWeekRange(startKey: string): string {
  return `${fmtDayShort(startKey)} – ${fmtDayShort(addDays(startKey, 6))}`;
}
export function fmtDateTime(d: Date | string, tz: string): string {
  return new Date(d).toLocaleString("en-GB", { timeZone: tz, day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", hour12: false });
}
export function fmtDateTimeLong(d: Date | string, tz: string): string {
  return new Date(d).toLocaleString("en-GB", { timeZone: tz, day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", hour12: false });
}

/** Convert a "YYYY-MM-DDTHH:mm" local (tz) value from <input type=datetime-local> into a Date. */
export function localInputToDate(v: string, tz: string): Date {
  const [datePart, timePart = "00:00"] = v.split("T");
  const base = startOfDay(datePart, tz);
  const [hh, mm] = timePart.split(":").map(Number);
  return new Date(base.getTime() + (hh * 60 + mm) * 60_000);
}
