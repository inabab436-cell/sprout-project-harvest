import { describe, expect, it } from "vitest";
import { isOnline, sameDay } from "@/lib/presence";

describe("online now", () => {
  const now = Date.parse("2026-12-26T12:00:00Z");

  it("counts a fan seen within the last two minutes as online", () => {
    expect(isOnline(now - 30_000, now)).toBe(true);
    expect(isOnline(now - 119_000, now)).toBe(true);
  });

  it("counts a fan seen two minutes ago or earlier as offline", () => {
    expect(isOnline(now - 120_000, now)).toBe(false);
    expect(isOnline(now - 3_600_000, now)).toBe(false);
  });

  it("never shows a fan we know nothing about as online", () => {
    expect(isOnline(null, now)).toBe(false);
  });

  it("tells today's visits from earlier days", () => {
    const noon = new Date(2026, 11, 26, 12).getTime();
    expect(sameDay(noon, new Date(2026, 11, 26, 1).getTime())).toBe(true);
    expect(sameDay(noon, new Date(2026, 11, 25, 23).getTime())).toBe(false);
  });
});
