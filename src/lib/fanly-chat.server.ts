// The only place chat data is read or written. Every call names the fan the
// server has already verified; nothing here trusts an id sent by the browser.
import { z } from "zod";
import { getSupabaseAdmin } from "@/integrations/supabase/client.server";
import { cleanNickname } from "./nickname";
import { chatRowSchema, messageRowSchema, type ChatRow, type MessageRow } from "./fanly-rows";

async function call(fn: string, args: Record<string, unknown>): Promise<unknown> {
  const { data, error } = await getSupabaseAdmin().rpc(fn, args);
  if (error) {
    console.error(`[fanly] ${fn} failed: ${error.code} ${error.message}`);
    throw new Error("chat_failed");
  }
  const result: unknown = data;
  return result;
}

export async function myChats(userId: string): Promise<ChatRow[]> {
  return z.array(chatRowSchema).parse((await call("fanly_my_chats", { p_uid: userId })) ?? []);
}

export async function chatMessages(userId: string, chatId: string): Promise<MessageRow[]> {
  const rows = await call("fanly_chat_messages", { p_uid: userId, p_chat_id: chatId });
  return z.array(messageRowSchema).parse(rows ?? []);
}

export async function sendMessage(userId: string, chatId: string, body: string): Promise<MessageRow> {
  const row = await call("fanly_send_message", { p_uid: userId, p_chat_id: chatId, p_body: body });
  return messageRowSchema.parse(row);
}

export async function editMessage(userId: string, messageId: string, body: string): Promise<MessageRow> {
  const row = await call("fanly_edit_message", { p_uid: userId, p_message_id: messageId, p_body: body });
  return messageRowSchema.parse(row);
}

export async function deleteMessage(userId: string, messageId: string, everyone: boolean): Promise<MessageRow> {
  const row = await call("fanly_delete_message", {
    p_uid: userId,
    p_message_id: messageId,
    p_everyone: everyone,
  });
  return messageRowSchema.parse(row);
}

/** The fan has the chat open. Returns when, or null if it could not be recorded. */
export async function markRead(userId: string, chatId: string): Promise<string | null> {
  const at = await call("fanly_mark_read", { p_uid: userId, p_chat_id: chatId });
  return typeof at === "string" ? at : null;
}

/** "Typing…": told live to the other fan, never stored. Never fails a fan's request. */
export async function typing(userId: string, chatId: string): Promise<void> {
  await getSupabaseAdmin().rpc("fanly_typing", { p_uid: userId, p_chat_id: chatId });
}

export async function findMatch(userId: string, artistIds: string[]): Promise<string | null> {
  const chatId = await call("fanly_find_match", { p_uid: userId, p_artist_ids: artistIds });
  return typeof chatId === "string" ? chatId : null;
}

export async function cancelMatch(userId: string): Promise<void> {
  await call("fanly_cancel_match", { p_uid: userId });
}

export async function blockPeer(userId: string, chatId: string): Promise<void> {
  await call("fanly_block_peer", { p_uid: userId, p_chat_id: chatId });
}

export async function reportPeer(userId: string, chatId: string): Promise<void> {
  await call("fanly_report_peer", { p_uid: userId, p_chat_id: chatId });
}

/** When the other fan of this chat was last in the app; null when unknown. Never fails a fan's request. */
export async function peerSeen(userId: string, chatId: string): Promise<string | null> {
  const { data, error } = await getSupabaseAdmin().rpc("fanly_peer_seen", { p_uid: userId, p_chat_id: chatId });
  const seen: unknown = data;
  return !error && typeof seen === "string" ? seen : null;
}

/** "Still here": lets the owner's panel count who is online. Never fails a fan's request. */
export async function touchPresence(userId: string): Promise<void> {
  await getSupabaseAdmin().rpc("fanly_touch_presence", { p_uid: userId });
}

/** Saves the name this fan gives the other fan of a chat, or removes it when nothing is left of the typed words. */
export async function namePeer(userId: string, chatId: string, raw: string): Promise<string | null> {
  const saved = await call("fanly_name_peer", {
    p_uid: userId,
    p_chat_id: chatId,
    p_nickname: cleanNickname(raw),
  });
  return typeof saved === "string" ? saved : null;
}

/** Passes an artist's name on to the owner's panel; false when the fan reached the daily limit. */
export async function suggestArtist(userId: string, name: string): Promise<boolean> {
  return (await call("fanly_suggest_artist", { p_uid: userId, p_name: name })) === true;
}
