// A trial chat the owner sees in the preview only. It lives on the device: nothing in it
// is read from or written to the server.
import type { Chat, Message } from "./fanly-store";

export const DEMO_CHAT_ID = "demo";
const MESSAGE_PREFIX = "demo-";
const MINUTE = 60_000;

export function isDemoChat(chatId: string): boolean {
  return chatId === DEMO_CHAT_ID;
}

export function isDemoMessage(messageId: string): boolean {
  return messageId.startsWith(MESSAGE_PREFIX);
}

export function demoMessage(key: string, from: Message["from"], text: string, at: number): Message {
  return { id: `${MESSAGE_PREFIX}${key}`, from, text, at, edited: false, deleted: false };
}

/** texts: their first message, my answer, their latest message. */
export function buildDemoChat(
  artistId: string,
  texts: readonly [string, string, string],
  now: number,
): Chat {
  const [first, answer, latest] = texts;
  const messages = [
    demoMessage("1", "them", first, now - 32 * MINUTE),
    demoMessage("2", "me", answer, now - 30 * MINUTE),
    demoMessage("3", "them", latest, now - 26 * MINUTE),
  ];
  return {
    id: DEMO_CHAT_ID,
    artistId,
    alias: "482",
    nickname: null,
    createdAt: now - 33 * MINUTE,
    blocked: false,
    reported: false,
    last: { text: latest, mine: false, at: now - 26 * MINUTE, deleted: false },
    peerReadAt: now - 29 * MINUTE,
    // Starts offline; the fan "comes back" when the owner sends a message.
    peerSeenAt: now - 25 * MINUTE,
    typing: false,
    messages,
    loaded: true,
  };
}
