// The owner's panel: sign-in with the owner's email and password, and everything the
// panel reads or changes. Every data function checks the panel session first, so it
// cannot be reached without it, whatever the browser sends.
import { createHash, timingSafeEqual } from "node:crypto";
import { clearSession, getRequestHeader, getSession, updateSession } from "@tanstack/react-start/server";
import { z } from "zod";
import { getSupabaseAdmin } from "@/integrations/supabase/client.server";
import {
  accountSchema,
  adminChatSchema,
  overviewSchema,
  reportSchema,
  suggestionSchema,
  visitsSchema,
  type Account,
  type AdminChat,
  type Overview,
  type Report,
  type SignInResult,
  type Suggestion,
  type Visits,
} from "./fanly-admin-rows";
import { messageRowSchema, type MessageRow } from "./fanly-rows";
import { banDuration, type Restriction } from "./restriction";

/** The only person who may open the panel. */
const OWNER_EMAIL = "maiapdalmotalib@gmail.com";
const MIN_PASSWORD_LENGTH = 12;

type PanelSession = { v?: string };

// Built per call: secrets are injected per request. The preview runs in a frame,
// which only keeps cookies that are SameSite=None and partitioned.
function sessionConfig() {
  const password = process.env["FANLY_ADMIN_SESSION_SECRET"];
  if (!password || password.length < 32) throw new Error("panel_unavailable");
  return {
    password,
    name: "fanly-panel",
    maxAge: 60 * 60 * 12,
    cookie: { httpOnly: true, secure: true, sameSite: "none" as const, partitioned: true, path: "/" },
  };
}

function sha256(value: string): Buffer {
  return createHash("sha256").update(value, "utf8").digest();
}

/** Null keeps the panel shut: the password is missing or too short to resist guessing. */
function ownerPasswordHash(): Buffer | null {
  const password = process.env["FANLY_ADMIN_PASSWORD"];
  return password && password.length >= MIN_PASSWORD_LENGTH ? sha256(password) : null;
}

/** True while the session was opened with the password that is set right now. */
export async function panelUnlocked(): Promise<boolean> {
  const expected = ownerPasswordHash();
  if (!expected) return false;
  const session = await getSession<PanelSession>(sessionConfig());
  return session.data.v === expected.toString("hex");
}

async function requireOwner(): Promise<void> {
  if (!(await panelUnlocked())) throw new Error("forbidden");
}

async function rpc(fn: string, args: Record<string, unknown> = {}): Promise<unknown> {
  const { data, error } = await getSupabaseAdmin().rpc(fn, args);
  if (error) {
    console.error(`[fanly-admin] ${fn} failed: ${error.code} ${error.message}`);
    throw new Error("panel_failed");
  }
  const result: unknown = data;
  return result;
}

/** Takes one of the allowed tries; anything but a clear yes means no. */
async function takeAttempt(key: string, limit: number, window: string): Promise<"ok" | "over" | "unready"> {
  const { data, error } = await getSupabaseAdmin().rpc("take_sign_in_attempt", {
    _key: key,
    _limit: limit,
    _window: window,
  });
  // The counter is missing until fanly_admin.sql has been run; no counter, no sign-in.
  if (error) return "unready";
  return data === true ? "ok" : "over";
}

export async function panelSignIn(email: string, password: string): Promise<SignInResult> {
  const expected = ownerPasswordHash();
  if (!expected) return "unset";

  // Count the try before looking at what was typed: 5 per address in 15 minutes,
  // 50 in an hour from everywhere.
  const address = getRequestHeader("cf-connecting-ip") ?? "none";
  const keys = [`person:owner:${address}`, "person:owner"] as const;
  for (const [key, limit, window] of [
    [keys[0], 5, "15 minutes"],
    [keys[1], 50, "1 hour"],
  ] as const) {
    const attempt = await takeAttempt(key, limit, window);
    if (attempt === "unready") return "unready";
    if (attempt === "over") return "locked";
  }

  const emailOk = timingSafeEqual(sha256(email.trim().toLowerCase()), sha256(OWNER_EMAIL));
  const passwordOk = timingSafeEqual(sha256(password), expected);
  if (!emailOk || !passwordOk) return "wrong";

  await rpc("clear_sign_in_attempts", { _keys: [...keys] });
  await updateSession<PanelSession>(sessionConfig(), { v: expected.toString("hex") });
  return "ok";
}

export async function panelSignOut(): Promise<void> {
  await clearSession(sessionConfig());
}

// ------------------------------------------------------------ reads

export async function overview(): Promise<Overview> {
  await requireOwner();
  return overviewSchema.parse(await rpc("fanly_admin_overview"));
}

export async function allChats(): Promise<AdminChat[]> {
  await requireOwner();
  return z.array(adminChatSchema).parse((await rpc("fanly_admin_chats")) ?? []);
}

export async function chatMessages(chatId: string): Promise<MessageRow[]> {
  await requireOwner();
  return z.array(messageRowSchema).parse((await rpc("fanly_admin_messages", { p_chat_id: chatId })) ?? []);
}

export async function reports(): Promise<Report[]> {
  await requireOwner();
  return z.array(reportSchema).parse((await rpc("fanly_admin_reports")) ?? []);
}

export async function suggestions(): Promise<Suggestion[]> {
  await requireOwner();
  return z.array(suggestionSchema).parse((await rpc("fanly_admin_suggestions")) ?? []);
}

export async function visits(): Promise<Visits> {
  await requireOwner();
  return visitsSchema.parse(await rpc("fanly_admin_visits"));
}

export async function accounts(): Promise<Account[]> {
  await requireOwner();
  return z.array(accountSchema).parse((await rpc("fanly_admin_accounts")) ?? []);
}

// ------------------------------------------------------------ actions

export async function handleReport(reportId: string, handled: boolean): Promise<void> {
  await requireOwner();
  await rpc("fanly_admin_handle_report", { p_id: reportId, p_handled: handled });
}

export async function handleSuggestion(name: string, handled: boolean): Promise<void> {
  await requireOwner();
  await rpc("fanly_admin_handle_suggestion", { p_name: name, p_handled: handled });
}

function failed(action: string, message: string): never {
  console.error(`[fanly-admin] ${action} failed: ${message}`);
  throw new Error("panel_failed");
}

/** Restricts a fan for a while, bans them for good, or lifts either. */
export async function restrict(userId: string, restriction: Restriction): Promise<void> {
  await requireOwner();
  const { error } = await getSupabaseAdmin().auth.admin.updateUserById(userId, {
    ban_duration: banDuration(restriction),
  });
  if (error) failed("restrict", error.message);
}

export async function editEmail(userId: string, email: string): Promise<void> {
  await requireOwner();
  const { error } = await getSupabaseAdmin().auth.admin.updateUserById(userId, {
    email,
    email_confirm: true,
  });
  if (error) failed("edit", error.message);
}

/** Removes the account; its chats, messages and reports go with it. */
export async function deleteAccount(userId: string): Promise<void> {
  await requireOwner();
  const { error } = await getSupabaseAdmin().auth.admin.deleteUser(userId);
  if (error) failed("delete", error.message);
}
