import { useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { LogOut, UserRound } from "lucide-react";
import { toast } from "sonner";
import { FindFanLink } from "@/components/FindFanLink";
import { BackButton, LangToggle, Screen, Wordmark, primaryButton, quietButton } from "@/components/Screen";
import { signOut, useFanly } from "@/lib/fanly-store";
import { useT } from "@/lib/i18n";

export const Route = createFileRoute("/account")({
  head: () => ({
    meta: [
      { title: "حسابي — Fanly" },
      { name: "description", content: "حسابك على Fanly وتسجيل الخروج منه." },
      { property: "og:title", content: "حسابي — Fanly" },
      { property: "og:description", content: "حسابك على Fanly وتسجيل الخروج منه." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AccountScreen,
});

function AccountScreen() {
  const { authReady, account, email } = useFanly();
  const { t } = useT();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);

  function leave() {
    if (busy) return;
    setBusy(true);
    signOut()
      .then(() => navigate({ to: "/", replace: true }))
      .catch(() => {
        setBusy(false);
        toast(t.actionError);
      });
  }

  return (
    <Screen className="px-6 pt-safe pb-safe">
      <header className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <BackButton to="/chats" />
          <Wordmark />
        </div>
        <div className="flex items-center gap-2">
          <FindFanLink />
          <LangToggle />
        </div>
      </header>

      <main className="flex flex-1 flex-col justify-center py-8">
        <h1 className="font-display text-[1.375rem] font-bold leading-snug">{t.account}</h1>

        {!authReady ? null : account === "saved" ? (
          <>
            <div className="mt-6 grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3.5 rounded-3xl border bg-card px-4 py-4">
              <span className="inline-flex size-12 shrink-0 items-center justify-center rounded-full bg-tint text-primary">
                <UserRound aria-hidden="true" className="size-6" strokeWidth={1.75} />
              </span>
              <span className="min-w-0">
                {email ? (
                  <span dir="ltr" className="block truncate text-start text-[0.9375rem] font-bold">
                    {email}
                  </span>
                ) : null}
                <span className="block text-xs leading-relaxed text-muted-foreground">{t.accountGoogle}</span>
              </span>
            </div>
            <p className="mt-4 text-sm leading-relaxed text-muted-foreground">{t.savedBody}</p>
            <Link to="/chats" className={`${primaryButton} mt-8`}>
              {t.chats}
            </Link>
            <button type="button" disabled={busy} onClick={leave} className={`${quietButton} mt-3 w-full text-destructive`}>
              <LogOut aria-hidden="true" className="size-4.5 rtl:rotate-180" strokeWidth={1.75} />
              {t.signOut}
            </button>
          </>
        ) : account === "guest" ? (
          <>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{t.accountGuest}</p>
            <Link to="/save" className={`${primaryButton} mt-8`}>
              {t.register}
            </Link>
          </>
        ) : (
          <>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{t.accountNone}</p>
            <Link to="/auth" className={`${primaryButton} mt-8`}>
              {t.signIn}
            </Link>
          </>
        )}
      </main>
    </Screen>
  );
}
