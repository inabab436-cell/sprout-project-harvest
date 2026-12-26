import { describe, expect, it } from "vitest";
import { chatIdInput, matchInput, sendInput } from "@/lib/fanly-rows";

const CHAT = "3f2c1a4e-8b7d-4c6f-9a1b-2d3e4f5a6b7c";

describe("what the browser may ask the chat server", () => {
  it("never carries a user id: extra fields such as a sender are dropped", () => {
    const parsed = sendInput.parse({ chatId: CHAT, body: "hi", senderId: "someone-else", p_uid: "x" });
    expect(parsed).toEqual({ chatId: CHAT, body: "hi" });
  });

  it("accepts a message of 1 to 2000 characters after trimming", () => {
    expect(sendInput.parse({ chatId: CHAT, body: "  hi  " }).body).toBe("hi");
    expect(sendInput.safeParse({ chatId: CHAT, body: "   " }).success).toBe(false);
    expect(sendInput.safeParse({ chatId: CHAT, body: "a".repeat(2001) }).success).toBe(false);
  });

  it("accepts only real chat ids", () => {
    expect(chatIdInput.safeParse({ chatId: "not-an-id" }).success).toBe(false);
  });

  it("searches among 1 to 4 known-looking artist ids", () => {
    expect(matchInput.safeParse({ artistIds: ["nancy"] }).success).toBe(true);
    expect(matchInput.safeParse({ artistIds: [] }).success).toBe(false);
    expect(matchInput.safeParse({ artistIds: ["a", "b", "c", "d", "e"].map((x) => x + x) }).success).toBe(false);
    expect(matchInput.safeParse({ artistIds: ["DROP TABLE"] }).success).toBe(false);
  });
});
