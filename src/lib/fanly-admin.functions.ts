import { createServerFn } from "@tanstack/react-start";
import {
  adminChatInput,
  deleteInput,
  editEmailInput,
  handleReportInput,
  handleSuggestionInput,
  restrictInput,
  signInInput,
} from "./fanly-admin-rows";
import * as panel from "./fanly-admin.server";

// The panel's sign-in. Every other function below refuses without its session:
// the check lives in fanly-admin.server.ts, next to the data it guards.

export const panelStatusFn = createServerFn({ method: "GET" }).handler(async () => ({
  unlocked: await panel.panelUnlocked(),
}));

export const panelSignInFn = createServerFn({ method: "POST" })
  .inputValidator((d) => signInInput.parse(d))
  .handler(async ({ data }) => ({ result: await panel.panelSignIn(data.email, data.password) }));

export const panelSignOutFn = createServerFn({ method: "POST" }).handler(async () => {
  await panel.panelSignOut();
  return { ok: true };
});

export const panelOverviewFn = createServerFn({ method: "GET" }).handler(async () => panel.overview());

export const panelChatsFn = createServerFn({ method: "GET" }).handler(async () => panel.allChats());

export const panelMessagesFn = createServerFn({ method: "GET" })
  .inputValidator((d) => adminChatInput.parse(d))
  .handler(async ({ data }) => panel.chatMessages(data.chatId));

export const panelReportsFn = createServerFn({ method: "GET" }).handler(async () => panel.reports());

export const panelSuggestionsFn = createServerFn({ method: "GET" }).handler(async () => panel.suggestions());

export const panelVisitsFn = createServerFn({ method: "GET" }).handler(async () => panel.visits());

export const panelAccountsFn = createServerFn({ method: "GET" }).handler(async () => panel.accounts());

export const panelHandleReportFn = createServerFn({ method: "POST" })
  .inputValidator((d) => handleReportInput.parse(d))
  .handler(async ({ data }) => {
    await panel.handleReport(data.reportId, data.handled);
    return { ok: true };
  });

export const panelHandleSuggestionFn = createServerFn({ method: "POST" })
  .inputValidator((d) => handleSuggestionInput.parse(d))
  .handler(async ({ data }) => {
    await panel.handleSuggestion(data.name, data.handled);
    return { ok: true };
  });

export const panelRestrictFn = createServerFn({ method: "POST" })
  .inputValidator((d) => restrictInput.parse(d))
  .handler(async ({ data }) => {
    await panel.restrict(data.userId, data.restriction);
    return { ok: true };
  });

export const panelEditEmailFn = createServerFn({ method: "POST" })
  .inputValidator((d) => editEmailInput.parse(d))
  .handler(async ({ data }) => {
    await panel.editEmail(data.userId, data.email);
    return { ok: true };
  });

export const panelDeleteFn = createServerFn({ method: "POST" })
  .inputValidator((d) => deleteInput.parse(d))
  .handler(async ({ data }) => {
    await panel.deleteAccount(data.userId);
    return { ok: true };
  });
