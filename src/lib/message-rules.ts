// What a fan sees under a message of their own, and what they may do with any message.

/** One tick: sent. Two ticks: the other fan has had the chat open since it was sent. */
export type Receipt = "sent" | "read";

export function receiptOf(sentAt: number, peerReadAt: number | null): Receipt {
  return peerReadAt !== null && peerReadAt >= sentAt ? "read" : "sent";
}

export type MessageAction = "edit" | "deleteForMe" | "deleteForAll";

/**
 * A fan may edit or delete for everyone only their own message, and only while it
 * still has its words. Anyone may remove any message from their own screen.
 */
export function messageActions(message: { from: "me" | "them"; deleted: boolean }): MessageAction[] {
  if (message.from === "me" && !message.deleted) return ["edit", "deleteForMe", "deleteForAll"];
  return ["deleteForMe"];
}
