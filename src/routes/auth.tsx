import { useEffect, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { toast } from "sonner";
import { GoogleButton } from "@/components/GoogleButton";
import { FindFanLink } from "@/components/FindFanLink";
import { BackButton, LangToggle, Screen, Wordmark } from "@/components/Screen";
import { signInWithGoogle, useFanly } from "@/lib/fanly-store";
import { oauthFailure } from "@/lib/oauth-return";
import { useT } from "@/lib/i18n";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "تسجيل الدخول — Fanly" },
      { name: "description", content: "ادخل لتجد دردشاتك المحفوظة على Fanly." },
      { property: "og:title", content: "تسجيل الدخول — Fanly" },
      { property: "og:description", content: "ادخل لتجد دردشاتك المحفوظة على Fanly." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: Auth,
});

function Auth() {
  const { t } = useT();
  const navigate = useNavigate();
  const { authReady, account } = useFanly();
  const [busy, setBusy] = useState(false);

  // Back from Google: a refusal is said once, a saved account goes to its chats.
  useEffect(() => {
    if (oauthFailure(window.location.search, window.location.hash)) toast(t.authError);
  }, [t]);
  useEffect(() => {
    if (authReady && account === "saved") void navigate({ to: "/chats", replace: true });
  }, [authReady, account, navigate]);

  function google() {
    if (busy) return;
    setBusy(true);
    signInWithGoogle().catch(() => {
      setBusy(false);
      toast(t.authError);
    });
  }

  return (
    <Screen className="px-6 pt-safe pb-safe">
      <header className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <BackButton to="/" />
          <Wordmark />
        </div>
        <div className="flex items-center gap-2">
          <FindFanLink />
          <LangToggle />
        </div>
      </header>

      <main className="flex flex-1 flex-col justify-center py-8">
        <h1 className="font-display text-[1.375rem] font-bold leading-snug">{t.signInTitle}</h1>
        <p className="mt-2 mb-8 text-sm leading-relaxed text-muted-foreground">{t.signInBody}</p>
        <GoogleButton label={t.googleSignIn} disabled={busy} onClick={google} />
        <Link to="/" className="mt-4 block py-2 text-center text-sm text-muted-foreground">
          {t.cancel}
        </Link>
      </main>
    </Screen>
  );
}
