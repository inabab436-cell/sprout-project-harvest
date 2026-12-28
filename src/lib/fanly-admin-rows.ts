// Shapes shared by the browser and the server for the owner's panel.
import { z } from "zod";
import { RESTRICTIONS } from "./restriction";

export const overviewSchema = z.object({
  online: z.number(),
  online_registered: z.number(),
  registered: z.number(),
  chats: z.number(),
  messages: z.number(),
  open_reports: z.number(),
  artists: z.array(z.object({ artist_id: z.string(), chats: z.number(), fans: z.number() })),
});
export type Overview = z.infer<typeof overviewSchema>;

export const memberSchema = z.object({
  user_id: z.string(),
  alias_no: z.number(),
  email: z.string().nullable(),
  guest: z.boolean(),
  banned_until: z.string().nullable(),
});
export type Member = z.infer<typeof memberSchema>;

export const adminChatSchema = z.object({
  chat_id: z.string(),
  artist_id: z.string(),
  created_at: z.string(),
  last_at: z.string().nullable(),
  message_count: z.number(),
  last_body: z.string().nullable(),
  members: z.array(memberSchema),
});
export type AdminChat = z.infer<typeof adminChatSchema>;

export const reportSchema = z.object({
  id: z.string(),
  chat_id: z.string(),
  artist_id: z.string(),
  created_at: z.string(),
  handled_at: z.string().nullable(),
  reporter_alias: z.number().nullable(),
  reported_id: z.string(),
  reported_alias: z.number().nullable(),
  reported_email: z.string().nullable(),
  reported_guest: z.boolean(),
  reported_banned_until: z.string().nullable(),
  reports_against: z.number(),
});
export type Report = z.infer<typeof reportSchema>;

/** One suggested artist, with how many fans asked for them. */
export const suggestionSchema = z.object({
  name: z.string(),
  fans: z.number(),
  last_at: z.string(),
  handled: z.boolean(),
});
export type Suggestion = z.infer<typeof suggestionSchema>;

/** One visit to the app: from where, when, and how long the app was in front. */
export const visitSchema = z.object({
  id: z.string(),
  started_at: z.string(),
  seconds: z.number(),
  here: z.boolean(),
  country: z.string().nullable(),
  city: z.string().nullable(),
  time_zone: z.string().nullable(),
});
export type Visit = z.infer<typeof visitSchema>;

export const visitsSchema = z.object({
  here_now: z.number(),
  visitors_day: z.number(),
  visitors: z.number(),
  visits: z.number(),
  average_seconds: z.number(),
  countries: z.array(z.object({ country: z.string(), visitors: z.number() })),
  recent: z.array(visitSchema),
});
export type Visits = z.infer<typeof visitsSchema>;

export const accountSchema = z.object({
  user_id: z.string(),
  email: z.string().nullable(),
  created_at: z.string().nullable(),
  last_sign_in_at: z.string().nullable(),
  banned_until: z.string().nullable(),
  chats: z.number(),
  online: z.boolean(),
});
export type Account = z.infer<typeof accountSchema>;

/** One fan as the panel's actions see them, wherever they were picked from. */
export type Person = {
  userId: string;
  label: string;
  email: string | null;
  guest: boolean;
  bannedUntil: string | null;
};

export const signInInput = z.object({
  email: z.string().trim().max(200),
  password: z.string().max(200),
});
export const adminChatInput = z.object({ chatId: z.uuid() });
export const handleReportInput = z.object({ reportId: z.uuid(), handled: z.boolean() });
export const handleSuggestionInput = z.object({ name: z.string().min(1).max(40), handled: z.boolean() });
export const restrictInput = z.object({ userId: z.uuid(), restriction: z.enum(RESTRICTIONS) });
export const editEmailInput = z.object({ userId: z.uuid(), email: z.email().max(200) });
export const deleteInput = z.object({ userId: z.uuid() });

export type SignInResult = "ok" | "wrong" | "locked" | "unset" | "unready";
