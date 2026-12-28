// When a search that found nobody says so.

/** The owner asked for 20 to 30 seconds. */
const NOBODY_AFTER_SECONDS = 25;

export function nobodyOnline(elapsedSeconds: number): boolean {
  return elapsedSeconds >= NOBODY_AFTER_SECONDS;
}
