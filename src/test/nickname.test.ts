import { describe, expect, it } from "vitest";
import { NICKNAME_MAX, cleanNickname } from "@/lib/nickname";

describe("nickname", () => {
  it("keeps a simple name, trimmed and with single spaces", () => {
    expect(cleanNickname("  نجمة   الليل ")).toBe("نجمة الليل");
  });

  it("cuts a long name at 20 characters", () => {
    expect(NICKNAME_MAX).toBe(20);
    expect(cleanNickname("a".repeat(35))).toBe("a".repeat(20));
  });

  it("treats an empty name as no nickname", () => {
    expect(cleanNickname("   ")).toBeNull();
    expect(cleanNickname("")).toBeNull();
  });
});
