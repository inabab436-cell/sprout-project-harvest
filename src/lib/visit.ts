// What a visit records, and how its length is read. Shared by the browser and the server.
import { z } from "zod";

// All the browser may say about itself. Where it is comes from the server.
export const visitInput = z.object({
  visitorId: z.uuid(),
  timeZone: z
    .string()
    .regex(/^[A-Za-z0-9_+/-]{1,60}$/)
    .nullable()
    .catch(null),
});

/** A two-letter country, or null for the network's "unknown" (XX) and Tor (T1) marks. */
export function cleanCountry(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const code = raw.trim().toUpperCase();
  return /^[A-Z]{2}$/.test(code) && code !== "XX" ? code : null;
}

export function cleanCity(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  return raw.trim().slice(0, 80) || null;
}

/** 45 → 45s; 200 → 3m 20s; 3900 → 1h 5m. Parts that are zero are left out. */
export function stayParts(seconds: number): { hours: number; minutes: number; seconds: number } {
  const whole = Math.max(0, Math.round(seconds));
  const hours = Math.floor(whole / 3600);
  return {
    hours,
    minutes: Math.floor((whole % 3600) / 60),
    // Past an hour the seconds no longer matter.
    seconds: hours > 0 ? 0 : whole % 60,
  };
}
