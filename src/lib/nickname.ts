/** The longest name a fan may choose, in characters. */
export const NICKNAME_MAX = 20;

/**
 * What is kept of a typed nickname: trimmed, single spaces, at most NICKNAME_MAX
 * characters. Null means "no nickname": the fan goes back to their number.
 */
export function cleanNickname(raw: string): string | null {
  const name = Array.from(raw.replace(/\s+/g, " ").trim()).slice(0, NICKNAME_MAX).join("").trim();
  return name || null;
}
