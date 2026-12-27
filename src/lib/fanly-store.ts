// The app's single data layer. Chats, messages, matching, block and report go through the
// app's server (fanly-chat.functions.ts), never from the browser to the database. The
// browser only signs in and listens to its own private live inbox. The artist choice
// stays on the device.
import { useSyncExternalStore } from "react";
import type { RealtimeChannel, Session } from "@supabase/supabase-js";
import { z } from "zod";
import { clampSelection, toggleArtist as applyToggle, type Selection } from "./selection";
import {
  blockPeerFn,
  cancelMatchFn,
  chatMessagesFn,
  deleteMessageFn,
  editMessageFn,
  findMatchFn,
  markReadFn,
  myChatsFn,
  namePeerFn,
  peerSeenFn,
  pingFn,
  reportPeerFn,
  sendMessageFn,
  suggestArtistFn,
  typingFn,
} from "./fanly-chat.functions";
import {
  messageRowSchema,
  readEventSchema,
  typingEventSchema,
  type ChatRow,
  type MessageRow,
} from "./fanly-rows";
import { forgetSession, getSupabase, keepSession } from "./supabase-browser";
import { DEMO_CHAT_ID, buildDemoChat, demoMessage, isDemoChat, isDemoMessage } from "./demo-chat";
import { strings } from "./i18n";
import { cleanNickname } from "./nickname";
import { isPreviewHost } from "./preview-host";

export type Message = {
  id: string;
  from: "me" | "them";
  text: string;
  at: number;
  /** The sender changed the words after sending. */
  edited: boolean;
  /** The sender removed it for both fans: no words left. */
  deleted: boolean;
};

export type Chat = {
  id: string;
  artistId: string;
  /** The other fan's number, e.g. "482". */
  alias: string;
  /** The name this fan gave the other fan; only this fan sees it. */
  nickname: string | null;
  createdAt: number;
  blocked: boolean;
  reported: boolean;
  /** Latest message, for the inbox. */
  last: { text: string; mine: boolean; at: number; deleted: boolean } | null;
  /** When the other fan last had this chat open: my messages up to then are read. */
  peerReadAt: number | null;
  /** When the other fan was last in the app; null while unknown. */
  peerSeenAt: number | null;
  /** The other fan is writing right now. */
  typing: boolean;
  /** Full history once the chat has been opened. */
  messages: Message[];
  loaded: boolean;
};

/**
 * none: not signed in. guest: chatting without an account (gone when they leave).
 * saved: signed in with Google, so the chats stay.
 */
export type Account = "none" | "guest" | "saved";

type State = Selection & {
  /** The artist choice has been read from the device. */
  ready: boolean;
  /** We know whether this fan is signed in. */
  authReady: boolean;
  account: Account;
  email: string | null;
  userId: string | null;
  chats: Chat[];
  chatsLoaded: boolean;
};

const KEY = "fanly:v2";
const INITIAL: State = {
  ready: false,
  authReady: false,
  account: "none",
  email: null,
  userId: null,
  favorite: null,
  extras: [],
  chats: [],
  chatsLoaded: false,
};

let state: State = INITIAL;
let started = false;
let inbox: RealtimeChannel | null = null;
const listeners = new Set<() => void>();

function set(patch: Partial<State>) {
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
}

function saveSelection() {
  try {
    const { favorite, extras } = state;
    localStorage.setItem(KEY, JSON.stringify({ favorite, extras }));
  } catch {
    // Storage unavailable: keep working in memory.
  }
}

const savedSchema = z.object({
  favorite: z.string().nullable().catch(null),
  extras: z.array(z.string()).catch([]),
});

function start() {
  if (started || typeof window === "undefined") return;
  started = true;
  let saved: Partial<Selection> = {};
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const parsed = savedSchema.safeParse(JSON.parse(raw));
      if (parsed.success) saved = parsed.data;
    }
  } catch {
    saved = {};
  }
  state = {
    ...state,
    ready: true,
    ...clampSelection({
      favorite: typeof saved.favorite === "string" ? saved.favorite : null,
      extras: Array.isArray(saved.extras) ? saved.extras : [],
    }),
  };

  state = { ...state, chats: previewDemo() };

  getSupabase()
    .then((sb) => {
      sb.auth.onAuthStateChange((_event, session) => {
        // Never call Supabase from inside this callback; defer to the next tick.
        setTimeout(() => applySession(session), 0);
      });
    })
    .catch(() => set({ authReady: true }));
}

function accountOf(session: Session | null): Account {
  if (!session) return "none";
  return session.user.is_anonymous ? "guest" : "saved";
}

function applySession(session: Session | null) {
  const userId = session?.user.id ?? null;
  const changed = userId !== state.userId;
  const account = accountOf(session);
  // A saved fan stays signed in after leaving; a guest's session ends with the tab.
  if (account === "saved") keepSession();
  set({
    authReady: true,
    userId,
    account,
    email: session?.user.email ?? null,
    ...(changed ? { chats: state.chats.filter((c) => isDemoChat(c.id)), chatsLoaded: false } : {}),
  });
  if (!changed) return;
  stopPings();
  void stopInbox().then(() => {
    if (!userId) return;
    startPings();
    void loadChats().catch(() => undefined);
    void startInbox().catch(() => undefined);
  });
}

/** Tells the server this fan is still here, once a minute while the app is in front. */
const PING_EVERY_MS = 60_000;
let pings: ReturnType<typeof setInterval> | undefined;

function ping() {
  if (!state.userId || document.visibilityState !== "visible") return;
  void pingFn().catch(() => undefined);
}

function startPings() {
  stopPings();
  ping();
  pings = setInterval(ping, PING_EVERY_MS);
}

function stopPings() {
  clearInterval(pings);
  pings = undefined;
}

function subscribe(listener: () => void) {
  start();
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useFanly(): State {
  return useSyncExternalStore(
    subscribe,
    () => state,
    () => INITIAL,
  );
}

// ------------------------------------------------------------ artist choice

export function toggleArtist(id: string) {
  set(applyToggle(state, id));
  saveSelection();
}

// ------------------------------------------------------------ chats

function toMessage(row: MessageRow): Message {
  return {
    id: row.id,
    from: row.sender_id === state.userId ? "me" : "them",
    text: row.body,
    at: Date.parse(row.created_at),
    edited: Boolean(row.edited_at),
    deleted: Boolean(row.deleted_at),
  };
}

export async function loadChats(): Promise<void> {
  const userId = state.userId;
  if (!userId) return;
  let rows: ChatRow[];
  try {
    rows = await myChatsFn();
  } catch {
    throw new Error("load_failed");
  }
  if (state.userId !== userId) return;
  const previous = new Map(state.chats.map((c) => [c.id, c]));
  const mine = rows.map((row): Chat => {
      const old = previous.get(row.chat_id);
      return {
        id: row.chat_id,
        artistId: row.artist_id,
        alias: String(row.peer_alias),
        nickname: row.peer_nickname ?? null,
        createdAt: Date.parse(row.created_at),
        blocked: row.blocked,
        reported: row.reported,
        last:
          row.last_body !== null && row.last_at !== null
            ? {
                text: row.last_body,
                mine: row.last_mine === true,
                at: Date.parse(row.last_at),
                deleted: row.last_deleted === true,
              }
            : null,
        peerReadAt: Math.max(old?.peerReadAt ?? 0, row.peer_read_at ? Date.parse(row.peer_read_at) : 0) || null,
        peerSeenAt: old?.peerSeenAt ?? null,
        typing: old?.typing ?? false,
        messages: old?.messages ?? [],
        loaded: old?.loaded ?? false,
      };
  });
  set({ chatsLoaded: true, chats: [...mine, ...state.chats.filter((c) => isDemoChat(c.id))] });
}

/** The trial chat, shown in the owner's preview only and never on the published site. */
function previewDemo(): Chat[] {
  if (!isPreviewHost(window.location.hostname)) return [];
  const t = strings();
  return [buildDemoChat(state.favorite ?? "elissa", [t.demoThem1, t.demoMe, t.demoThem2], Date.now())];
}

function updateChat(id: string, change: (chat: Chat) => Chat) {
  set({ chats: state.chats.map((c) => (c.id === id ? change(c) : c)) });
}

/** Adds a message once, whether it arrives from our own send or from Realtime. */
function addMessage(row: MessageRow) {
  const chat = state.chats.find((c) => c.id === row.chat_id);
  if (!chat) {
    void loadChats().catch(() => undefined);
    return;
  }
  const message = toMessage(row);
  updateChat(row.chat_id, (c) => {
    const known = c.messages.some((m) => m.id === message.id);
    const isLatest = !c.last || message.at >= c.last.at;
    return {
      ...c,
      messages: known || !c.loaded ? c.messages : [...c.messages, message].toSorted((a, b) => a.at - b.at),
      last: isLatest
        ? { text: message.text, mine: message.from === "me", at: message.at, deleted: message.deleted }
        : c.last,
      // Their message arrived, so they stopped writing.
      typing: message.from === "them" ? false : c.typing,
    };
  });
  // Newest conversation first.
  const sorted = state.chats.toSorted(
    (a, b) => (b.last?.at ?? b.createdAt) - (a.last?.at ?? a.createdAt),
  );
  set({ chats: sorted });
}

/**
 * One live subscription: this fan's private inbox. Only they may listen to it, and the
 * database pushes every new message of their chats into it.
 */
async function startInbox() {
  const sb = await getSupabase();
  if (inbox || !state.userId) return;
  await sb.realtime.setAuth();
  if (inbox || !state.userId) return;
  inbox = sb
    .channel(`fanly:${state.userId}`, { config: { private: true } })
    .on("broadcast", { event: "message" }, (message) => {
      const row = messageRowSchema.safeParse(message["payload"]);
      if (row.success) addMessage(row.data);
    })
    .on("broadcast", { event: "update" }, (message) => {
      const row = messageRowSchema.safeParse(message["payload"]);
      if (row.success) changeMessage(row.data);
    })
    .on("broadcast", { event: "read" }, (message) => {
      const read = readEventSchema.safeParse(message["payload"]);
      if (read.success) peerRead(read.data.chat_id, Date.parse(read.data.read_at));
    })
    .on("broadcast", { event: "typing" }, (message) => {
      const typing = typingEventSchema.safeParse(message["payload"]);
      if (typing.success) peerTyping(typing.data.chat_id);
    })
    .subscribe();
}

async function stopInbox() {
  if (!inbox) return;
  const channel = inbox;
  inbox = null;
  const sb = await getSupabase();
  await sb.removeChannel(channel);
}

/** Loads a chat's history. Safe to call again: it also catches up after a lost connection. */
export async function openChat(chatId: string): Promise<void> {
  if (!state.userId || isDemoChat(chatId)) return;
  if (!state.chats.some((c) => c.id === chatId)) await loadChats();
  if (!state.chats.some((c) => c.id === chatId)) return;
  let rows: MessageRow[];
  try {
    rows = await chatMessagesFn({ data: { chatId } });
  } catch {
    throw new Error("load_failed");
  }
  updateChat(chatId, (c) => ({ ...c, loaded: true, messages: rows.map(toMessage) }));
}

export async function sendMessage(chatId: string, text: string): Promise<void> {
  const body = text.trim();
  if (!body) return;
  if (isDemoChat(chatId)) {
    const now = Date.now();
    const message = demoMessage(crypto.randomUUID(), "me", body, now);
    updateChat(chatId, (c) => ({
      ...c,
      messages: [...c.messages, message],
      last: lastOf([message], c.last),
      peerSeenAt: now,
    }));
    return;
  }
  let row: MessageRow;
  try {
    row = await sendMessageFn({ data: { chatId, body } });
  } catch {
    throw new Error("send_failed");
  }
  addMessage(row);
}

// ------------------------------------------------------------ edit / delete / read / typing

/** The inbox line follows the newest message the fan can still see. */
function lastOf(messages: Message[], fallback: Chat["last"]): Chat["last"] {
  const newest = messages.at(-1);
  if (!newest) return fallback;
  return { text: newest.text, mine: newest.from === "me", at: newest.at, deleted: newest.deleted };
}

/** A message was edited or deleted for everyone: swap it in place. */
function changeMessage(row: MessageRow) {
  const message = toMessage(row);
  updateChat(row.chat_id, (c) => {
    const messages = c.messages.map((m) => (m.id === message.id ? message : m));
    const wasLast = c.last !== null && c.last.at === message.at;
    return {
      ...c,
      messages,
      last: wasLast
        ? { text: message.text, mine: message.from === "me", at: message.at, deleted: message.deleted }
        : c.last,
    };
  });
}

export async function editMessage(messageId: string, text: string): Promise<void> {
  const body = text.trim();
  if (!body) return;
  if (isDemoMessage(messageId)) {
    updateChat(DEMO_CHAT_ID, (c) => {
      const messages = c.messages.map((m) => (m.id === messageId ? { ...m, text: body, edited: true } : m));
      return { ...c, messages, last: lastOf(messages, c.last) };
    });
    return;
  }
  let row: MessageRow;
  try {
    row = await editMessageFn({ data: { messageId, body } });
  } catch {
    throw new Error("edit_failed");
  }
  changeMessage(row);
}

/** everyone: remove the words for both fans. Otherwise it only leaves this fan's screen. */
export async function deleteMessage(chatId: string, messageId: string, everyone: boolean): Promise<void> {
  if (isDemoChat(chatId)) {
    updateChat(chatId, (c) => {
      const messages = everyone
        ? c.messages.map((m) => (m.id === messageId ? { ...m, text: "", deleted: true } : m))
        : c.messages.filter((m) => m.id !== messageId);
      return { ...c, messages, last: lastOf(messages, null) };
    });
    return;
  }
  let row: MessageRow;
  try {
    row = await deleteMessageFn({ data: { messageId, everyone } });
  } catch {
    throw new Error("delete_failed");
  }
  if (everyone) {
    changeMessage(row);
    return;
  }
  updateChat(chatId, (c) => {
    const messages = c.messages.filter((m) => m.id !== messageId);
    return { ...c, messages, last: c.loaded ? lastOf(messages, null) : c.last };
  });
}

function peerRead(chatId: string, at: number) {
  if (!Number.isFinite(at)) return;
  updateChat(chatId, (c) => ({ ...c, peerReadAt: Math.max(c.peerReadAt ?? 0, at) }));
}

/** The newest message of theirs we already reported as read, per chat. */
const readUpTo = new Map<string, number>();

/** Tell the other fan their messages were seen. Call while the chat is open and in front. */
export function markRead(chatId: string) {
  if (isDemoChat(chatId)) return;
  const chat = state.chats.find((c) => c.id === chatId);
  const newest = chat?.messages.findLast((m) => m.from === "them");
  if (!newest || (readUpTo.get(chatId) ?? 0) >= newest.at) return;
  const before = readUpTo.get(chatId);
  readUpTo.set(chatId, newest.at);
  markReadFn({ data: { chatId } }).catch(() => {
    // Not recorded: try again with the next message or the next visit.
    if (before === undefined) readUpTo.delete(chatId);
    else readUpTo.set(chatId, before);
  });
}

/** How long "typing…" stays after the last notice, and how often we send our own. */
const TYPING_SHOWN_MS = 4000;
const TYPING_SEND_EVERY_MS = 2500;
const typingTimers = new Map<string, ReturnType<typeof setTimeout>>();
let typingSent = { chatId: "", at: 0 };

function peerTyping(chatId: string) {
  clearTimeout(typingTimers.get(chatId));
  updateChat(chatId, (c) => (c.typing ? c : { ...c, typing: true }));
  typingTimers.set(
    chatId,
    setTimeout(() => {
      typingTimers.delete(chatId);
      updateChat(chatId, (c) => ({ ...c, typing: false }));
    }, TYPING_SHOWN_MS),
  );
}

/** Call on every keystroke: the other fan is told at most once every few seconds. */
export function notifyTyping(chatId: string) {
  if (isDemoChat(chatId)) return;
  const now = Date.now();
  if (typingSent.chatId === chatId && now - typingSent.at < TYPING_SEND_EVERY_MS) return;
  typingSent = { chatId, at: now };
  typingFn({ data: { chatId } }).catch(() => undefined);
}

/** Asks when the other fan was last here. Unknown stays unknown: it never fails the screen. */
export async function refreshPresence(chatId: string): Promise<void> {
  if (!state.userId || isDemoChat(chatId)) return;
  const seen = await peerSeenFn({ data: { chatId } }).catch(() => null);
  const at = seen ? Date.parse(seen) : Number.NaN;
  if (Number.isFinite(at)) updateChat(chatId, (c) => ({ ...c, peerSeenAt: at }));
}

export async function reportChat(id: string): Promise<void> {
  try {
    if (!isDemoChat(id)) await reportPeerFn({ data: { chatId: id } });
  } catch {
    throw new Error("report_failed");
  }
  updateChat(id, (c) => ({ ...c, reported: true }));
}

export async function blockChat(id: string): Promise<void> {
  try {
    if (!isDemoChat(id)) await blockPeerFn({ data: { chatId: id } });
  } catch {
    throw new Error("block_failed");
  }
  updateChat(id, (c) => ({ ...c, blocked: true }));
}

/** Gives the other fan of a chat a nickname only this fan sees; empty words remove it. */
export async function nameFan(chatId: string, raw: string): Promise<string | null> {
  let nickname: string | null;
  try {
    nickname = isDemoChat(chatId)
      ? cleanNickname(raw)
      : await namePeerFn({ data: { chatId, nickname: raw } });
  } catch {
    throw new Error("nickname_failed");
  }
  updateChat(chatId, (c) => ({ ...c, nickname }));
  return nickname;
}

// ------------------------------------------------------------ matching

let signingIn: Promise<void> | null = null;

async function startSession(): Promise<void> {
  const sb = await getSupabase();
  const { data } = await sb.auth.getSession();
  if (data.session) return;
  const { error } = await sb.auth.signInAnonymously();
  if (error) throw new Error("guest_failed");
}

/**
 * Guests get a session quietly the first time they look for a fan. Two searches
 * starting together share one sign-in, so a fan is never two guests at once.
 */
function ensureSession(): Promise<void> {
  signingIn ??= startSession().finally(() => {
    signingIn = null;
  });
  return signingIn;
}

/** Ask once for a partner; returns the chat id when paired, null while still waiting. */
export async function findMatch(artistIds: string[]): Promise<string | null> {
  await ensureSession();
  let chatId: string | null;
  try {
    chatId = await findMatchFn({ data: { artistIds } });
  } catch {
    throw new Error("match_failed");
  }
  if (chatId) await loadChats();
  return chatId;
}

export async function cancelMatch(): Promise<void> {
  if (!state.userId) return;
  await cancelMatchFn().catch(() => undefined);
}

/** Sends the owner an artist to add. False when this fan already sent today's limit. */
export async function suggestArtist(name: string): Promise<boolean> {
  await ensureSession();
  try {
    return await suggestArtistFn({ data: { name } });
  } catch {
    throw new Error("suggest_failed");
  }
}

// ------------------------------------------------------------ account

/**
 * Save the guest by attaching their Google account: the fan stays the same
 * person, so their chats stay. The browser leaves for Google and returns to /save.
 */
export async function saveWithGoogle(): Promise<void> {
  const sb = await getSupabase();
  const { error } = await sb.auth.linkIdentity({
    provider: "google",
    options: { redirectTo: `${window.location.origin}/save` },
  });
  if (error) throw new Error("save_failed");
}

/** Open a saved account with Google. The browser leaves and returns to /auth. */
export async function signInWithGoogle(): Promise<void> {
  const sb = await getSupabase();
  const { error } = await sb.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: `${window.location.origin}/auth` },
  });
  if (error) throw new Error("sign_in_failed");
}

export async function signOut(): Promise<void> {
  const sb = await getSupabase();
  await sb.auth.signOut({ scope: "local" });
  forgetSession();
}
