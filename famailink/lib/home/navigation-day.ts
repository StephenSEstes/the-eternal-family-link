import { addDays, validDay } from "./calendar";

// A navigation hint, never a credential, access decision or saved preference.
export const dayHint = "__Host-famailink-day";

export function navigationDay(value?: string, now = new Date()) {
  if (!value || !validDay(value)) return;
  const utc = now.toISOString().slice(0, 10);
  if (value >= addDays(utc, -1) && value <= addDays(utc, 1)) return value;
}

export function setNavigationDay(now = new Date()) {
  // Only send the local calendar date. No location, timezone, identity or family data.
  const day = new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  try {
    document.cookie = dayHint + "=" + day + "; Path=/; Max-Age=15; Secure; SameSite=Strict";
  } catch {
    // The ordinary zone-aware Home request remains available if cookies are restricted.
  }
}
