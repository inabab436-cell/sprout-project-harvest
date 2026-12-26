import { describe, expect, it } from "vitest";
import { banDuration, restrictionState } from "@/lib/restriction";

describe("restricting a fan", () => {
  it("restricts for a day, a week or a month", () => {
    expect(banDuration("day")).toBe("24h");
    expect(banDuration("week")).toBe("168h");
    expect(banDuration("month")).toBe("720h");
  });

  it("bans permanently and lifts a restriction", () => {
    expect(banDuration("permanent")).toBe("876000h");
    expect(banDuration("none")).toBe("none");
  });

  it("reads a fan's state from the end of their restriction", () => {
    const now = Date.parse("2026-12-26T00:00:00Z");
    expect(restrictionState(null, now)).toBe("free");
    expect(restrictionState("2026-12-25T00:00:00Z", now)).toBe("free");
    expect(restrictionState("2026-12-27T00:00:00Z", now)).toBe("restricted");
    expect(restrictionState("2126-12-01T00:00:00Z", now)).toBe("permanent");
  });
});
