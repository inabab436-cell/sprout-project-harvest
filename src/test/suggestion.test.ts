import { describe, expect, it } from "vitest";
import { cleanSuggestion } from "@/lib/suggestion";

describe("artist suggestion", () => {
  it("keeps a name, trimmed and with single spaces", () => {
    expect(cleanSuggestion("  ماجدة   الرومي ")).toBe("ماجدة الرومي");
  });

  it("refuses an empty or one-letter name", () => {
    expect(cleanSuggestion("   ")).toBeNull();
    expect(cleanSuggestion(" م ")).toBeNull();
  });

  it("cuts a long name at 40 characters", () => {
    expect(cleanSuggestion("a".repeat(60))).toBe("a".repeat(40));
  });
});
