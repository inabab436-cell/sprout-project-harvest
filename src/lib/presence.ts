// When another fan counts as "online now", and how their last visit is dated.

/** The app says "still here" once a minute; two missed minutes means the fan has left. */
export const ONLINE_WINDOW_MS = 2 * 60_000;

/** seenAt: when the fan was last here, or null when unknown. */
export function isOnline(seenAt: number | null, now: number): boolean {
  return seenAt !== null && now - seenAt < ONLINE_WINDOW_MS;
}

/** True when both moments fall on the same calendar day on this device. */
export function sameDay(a: number, b: number): boolean {
  const x = new Date(a);
  const y = new Date(b);
  return (
    x.getFullYear() === y.getFullYear() && x.getMonth() === y.getMonth() && x.getDate() === y.getDate()
  );
}
