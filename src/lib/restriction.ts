// What the owner can do to a fan from the panel, and how a fan's current state reads.

/** day, week, month: a temporary restriction. permanent: a ban for good. none: lift it. */
export const RESTRICTIONS = ["day", "week", "month", "permanent", "none"] as const;
export type Restriction = (typeof RESTRICTIONS)[number];

const HOURS: Record<Restriction, number | null> = {
  day: 24,
  week: 24 * 7,
  month: 24 * 30,
  // The auth service has no "forever"; a hundred years is the same thing here.
  permanent: 24 * 365 * 100,
  none: null,
};

/** The length the auth service is told, e.g. "24h"; "none" lifts the restriction. */
export function banDuration(restriction: Restriction): string {
  const hours = HOURS[restriction];
  return hours === null ? "none" : `${hours}h`;
}

const TEN_YEARS_MS = 1000 * 60 * 60 * 24 * 365 * 10;

/** A fan whose restriction has run out is free again; one far in the future is permanent. */
export function restrictionState(
  bannedUntil: string | null,
  now: number,
): "free" | "restricted" | "permanent" {
  if (!bannedUntil) return "free";
  const until = Date.parse(bannedUntil);
  if (Number.isNaN(until) || until <= now) return "free";
  return until - now > TEN_YEARS_MS ? "permanent" : "restricted";
}
