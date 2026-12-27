import { createServerFn } from "@tanstack/react-start";
import { fanlyAuth } from "./fanly-auth.middleware";
import * as chat from "./fanly-chat.server";
import { chatIdInput, deleteInput, editInput, matchInput, nicknameInput, sendInput, suggestInput } from "./fanly-rows";

// Every function acts as context.userId, the fan verified by fanlyAuth.

export const myChatsFn = createServerFn({ method: "GET" })
  .middleware([fanlyAuth])
  .handler(async ({ context }) => chat.myChats(context.userId));

export const chatMessagesFn = createServerFn({ method: "GET" })
  .middleware([fanlyAuth])
  .inputValidator((d) => chatIdInput.parse(d))
  .handler(async ({ data, context }) => chat.chatMessages(context.userId, data.chatId));

export const sendMessageFn = createServerFn({ method: "POST" })
  .middleware([fanlyAuth])
  .inputValidator((d) => sendInput.parse(d))
  .handler(async ({ data, context }) => chat.sendMessage(context.userId, data.chatId, data.body));

export const editMessageFn = createServerFn({ method: "POST" })
  .middleware([fanlyAuth])
  .inputValidator((d) => editInput.parse(d))
  .handler(async ({ data, context }) => chat.editMessage(context.userId, data.messageId, data.body));

export const deleteMessageFn = createServerFn({ method: "POST" })
  .middleware([fanlyAuth])
  .inputValidator((d) => deleteInput.parse(d))
  .handler(async ({ data, context }) =>
    chat.deleteMessage(context.userId, data.messageId, data.everyone),
  );

export const markReadFn = createServerFn({ method: "POST" })
  .middleware([fanlyAuth])
  .inputValidator((d) => chatIdInput.parse(d))
  .handler(async ({ data, context }) => chat.markRead(context.userId, data.chatId));

export const typingFn = createServerFn({ method: "POST" })
  .middleware([fanlyAuth])
  .inputValidator((d) => chatIdInput.parse(d))
  .handler(async ({ data, context }) => {
    await chat.typing(context.userId, data.chatId);
    return { ok: true };
  });

export const findMatchFn = createServerFn({ method: "POST" })
  .middleware([fanlyAuth])
  .inputValidator((d) => matchInput.parse(d))
  .handler(async ({ data, context }) => chat.findMatch(context.userId, data.artistIds));

export const cancelMatchFn = createServerFn({ method: "POST" })
  .middleware([fanlyAuth])
  .handler(async ({ context }) => chat.cancelMatch(context.userId));

export const blockPeerFn = createServerFn({ method: "POST" })
  .middleware([fanlyAuth])
  .inputValidator((d) => chatIdInput.parse(d))
  .handler(async ({ data, context }) => chat.blockPeer(context.userId, data.chatId));

export const reportPeerFn = createServerFn({ method: "POST" })
  .middleware([fanlyAuth])
  .inputValidator((d) => chatIdInput.parse(d))
  .handler(async ({ data, context }) => chat.reportPeer(context.userId, data.chatId));

export const peerSeenFn = createServerFn({ method: "GET" })
  .middleware([fanlyAuth])
  .inputValidator((d) => chatIdInput.parse(d))
  .handler(async ({ data, context }) => chat.peerSeen(context.userId, data.chatId));

export const pingFn = createServerFn({ method: "POST" })
  .middleware([fanlyAuth])
  .handler(async ({ context }) => {
    await chat.touchPresence(context.userId);
    return { ok: true };
  });

export const namePeerFn = createServerFn({ method: "POST" })
  .middleware([fanlyAuth])
  .inputValidator((d) => nicknameInput.parse(d))
  .handler(async ({ data, context }) => chat.namePeer(context.userId, data.chatId, data.nickname));

/** False when this fan has sent today's limit of suggestions. */
export const suggestArtistFn = createServerFn({ method: "POST" })
  .middleware([fanlyAuth])
  .inputValidator((d) => suggestInput.parse(d))
  .handler(async ({ data, context }) => chat.suggestArtist(context.userId, data.name));
