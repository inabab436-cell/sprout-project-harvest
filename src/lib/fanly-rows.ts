// Shapes shared by the browser and the server for chat data and chat requests.
import { z } from "zod";
import { cleanSuggestion } from "./suggestion";

export const chatRowSchema = z.object({
  chat_id: z.string(),
  artist_id: z.string(),
  created_at: z.string(),
  peer_alias: z.union([z.number(), z.string()]),
  last_body: z.string().nullable(),
  last_mine: z.boolean().nullable(),
  last_at: z.string().nullable(),
  blocked: z.boolean(),
  reported: z.boolean(),
  // Absent until the owner's database has the edit/delete/read update.
  last_deleted: z.boolean().nullable().optional(),
  peer_read_at: z.string().nullable().optional(),
  // Absent until the owner's database has the nickname update.
  peer_nickname: z.string().nullable().optional(),
});
export type ChatRow = z.infer<typeof chatRowSchema>;

export const messageRowSchema = z.object({
  id: z.string(),
  chat_id: z.string(),
  sender_id: z.string(),
  body: z.string(),
  created_at: z.string(),
  edited_at: z.string().nullable().optional(),
  deleted_at: z.string().nullable().optional(),
});
export type MessageRow = z.infer<typeof messageRowSchema>;

// What the browser may ask for. It never names a user: the server takes the
// fan's identity from the verified session only.
export const chatIdInput = z.object({ chatId: z.uuid() });
export const sendInput = z.object({ chatId: z.uuid(), body: z.string().trim().min(1).max(2000) });
export const editInput = z.object({ messageId: z.uuid(), body: z.string().trim().min(1).max(2000) });
export const deleteInput = z.object({ messageId: z.uuid(), everyone: z.boolean() });
export const nicknameInput = z.object({ chatId: z.uuid(), nickname: z.string().max(200) });
export const suggestInput = z.object({
  name: z
    .string()
    .max(200)
    .transform((raw, ctx) => {
      const name = cleanSuggestion(raw);
      if (name !== null) return name;
      ctx.addIssue({ code: "custom", message: "name_too_short" });
      return z.NEVER;
    }),
});
export const matchInput = z.object({
  artistIds: z.array(z.string().regex(/^[a-z]{2,24}$/)).min(1).max(4),
});

// Live notices pushed to a fan's private inbox, besides whole messages.
export const readEventSchema = z.object({ chat_id: z.string(), read_at: z.string() });
export const typingEventSchema = z.object({ chat_id: z.string() });
