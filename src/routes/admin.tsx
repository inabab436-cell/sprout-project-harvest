import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { AdminAccounts } from "@/components/admin/AdminAccounts";
import { AdminChats } from "@/components/admin/AdminChats";
import { AdminLogin } from "@/components/admin/AdminLogin";
import { AdminOverview } from "@/components/admin/AdminOverview";
import { AdminReports } from "@/components/admin/AdminReports";
import { AdminSuggestions } from "@/components/admin/AdminSuggestions";
import { AdminVisits } from "@/components/admin/AdminVisits";
import { Note, smallButton } from "@/components/admin/parts";
import { BackButton, Screen, Wordmark } from "@/components/Screen";
import { panelSignOutFn, panelStatusFn } from "@/lib/fanly-admin.functions";
import { useT } from "@/lib/i18n";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/admin")({
  validateSearch: z.object({ tab: z.string().optional(), chat: z.string().optional() }),
  head: () => ({
    meta: [
      { title: "لوحة الإدارة — Fanly" },
      { name: "description", content: "لوحة إدارة Fanly." },
      { property: "og:title", content: "لوحة الإدارة — Fanly" },
      { property: "og:description", content: "لوحة إدارة Fanly." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: Admin,
});

const TABS = ["overview", "visits", "chats", "reports", "suggestions", "accounts"] as const;

function Admin() {
  const { t } = useT();
  const { tab, chat } = Route.useSearch();
  const queryClient = useQueryClient();
  const loadStatus = useServerFn(panelStatusFn);
  const signOut = useServerFn(panelSignOutFn);
  const status = useQuery({ queryKey: ["panel", "status"], queryFn: () => loadStatus() });
  const exit = useMutation({
    mutationFn: () => signOut(),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["panel"] }),
  });
  const current = TABS.find((name) => name === tab) ?? "overview";
  const labels = {
    overview: t.admin.tabOverview,
    visits: t.admin.tabVisits,
    chats: t.admin.tabChats,
    reports: t.admin.tabReports,
    suggestions: t.admin.tabSuggestions,
    accounts: t.admin.tabAccounts,
  };
  const unlocked = status.data?.unlocked === true;

  return (
    <Screen className="px-6 pt-safe pb-safe">
      <header className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <BackButton to="/" fixed />
          <Wordmark />
        </div>
        {unlocked ? (
          <button type="button" disabled={exit.isPending} className={smallButton} onClick={() => exit.mutate()}>
            {t.admin.exit}
          </button>
        ) : null}
      </header>

      {status.isError ? (
        <main className="flex flex-1 flex-col justify-center py-8">
          <Note>{t.admin.failed}</Note>
        </main>
      ) : !status.data ? null : !unlocked ? (
        <AdminLogin />
      ) : (
        <main className="flex-1 pb-10 pt-7">
          <h1 className="font-display text-[1.375rem] font-bold leading-snug">{t.admin.title}</h1>
          <nav className="mt-4 mb-5 grid grid-cols-3 gap-1 rounded-2xl bg-secondary p-1">
            {TABS.map((name) => (
              <Link
                key={name}
                to="/admin"
                search={{ tab: name }}
                className={cn(
                  "flex h-9 items-center justify-center rounded-xl text-xs font-medium text-muted-foreground transition",
                  name === current && "bg-card text-foreground shadow-xs",
                )}
              >
                {labels[name]}
              </Link>
            ))}
          </nav>
          {current === "overview" ? <AdminOverview /> : null}
          {current === "visits" ? <AdminVisits /> : null}
          {current === "chats" ? <AdminChats chatId={chat} /> : null}
          {current === "reports" ? <AdminReports /> : null}
          {current === "suggestions" ? <AdminSuggestions /> : null}
          {current === "accounts" ? <AdminAccounts /> : null}
        </main>
      )}
    </Screen>
  );
}
