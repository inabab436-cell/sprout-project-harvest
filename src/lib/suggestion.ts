/** Length limits of a suggested artist's name, in characters. */
export const SUGGESTION_MIN = 2;
export const SUGGESTION_MAX = 40;

/** What is kept of a typed name: trimmed, single spaces, cut to size. Null when too little is left to be a name. */
export function cleanSuggestion(raw: string): string | null {
  const letters = Array.from(raw.replace(/\s+/g, " ").trim()).slice(0, SUGGESTION_MAX);
  const name = letters.join("").trim();
  return Array.from(name).length >= SUGGESTION_MIN ? name : null;
}
