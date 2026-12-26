import { describe, expect, it } from "vitest";
import { messageActions, receiptOf } from "@/lib/message-rules";
import { deleteInput, editInput } from "@/lib/fanly-rows";

const MESSAGE = "3f2c1a4e-8b7d-4c6f-9a1b-2d3e4f5a6b7c";

describe("read ticks", () => {
  it("shows one tick while the other fan has not read the message", () => {
    expect(receiptOf(1000, null)).toBe("sent");
    expect(receiptOf(1000, 999)).toBe("sent");
  });

  it("shows two ticks once the other fan has read it", () => {
    expect(receiptOf(1000, 1000)).toBe("read");
    expect(receiptOf(1000, 5000)).toBe("read");
  });
});

describe("long-press options", () => {
  it("offers edit, delete for me and delete for everyone on my own message", () => {
    expect(messageActions({ from: "me", deleted: false })).toEqual(["edit", "deleteForMe", "deleteForAll"]);
  });

  it("offers only delete for me on the other fan's message", () => {
    expect(messageActions({ from: "them", deleted: false })).toEqual(["deleteForMe"]);
  });

  it("offers only delete for me on a message already deleted for everyone", () => {
    expect(messageActions({ from: "me", deleted: true })).toEqual(["deleteForMe"]);
  });
});

describe("what the browser may ask when editing or deleting", () => {
  it("never carries a user id and keeps edits to 1 to 2000 characters", () => {
    expect(editInput.parse({ messageId: MESSAGE, body: "  hi  ", p_uid: "x" })).toEqual({
      messageId: MESSAGE,
      body: "hi",
    });
    expect(editInput.safeParse({ messageId: MESSAGE, body: "  " }).success).toBe(false);
    expect(editInput.safeParse({ messageId: MESSAGE, body: "a".repeat(2001) }).success).toBe(false);
  });

  it("must say whether a delete is for everyone", () => {
    expect(deleteInput.safeParse({ messageId: MESSAGE }).success).toBe(false);
    expect(deleteInput.parse({ messageId: MESSAGE, everyone: true }).everyone).toBe(true);
  });
});
