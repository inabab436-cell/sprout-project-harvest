/**
 * Another fan has no picture of their own: they get one of these colours, picked
 * from the number they carry in that chat, so the same fan always looks the same.
 * Order: red, orange, yellow, green, teal, blue, purple, pink.
 */
export const FAN_HUES = [25, 55, 90, 145, 190, 250, 300, 350] as const;

export function fanHue(alias: string): number {
  const digits = alias.replace(/\D+/g, "");
  const index = digits ? Number(digits) % FAN_HUES.length : 0;
  return FAN_HUES[index] ?? FAN_HUES[0];
}
