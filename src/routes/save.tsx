import { useEffect, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { toast } from "sonner";
import { GoogleButton } from "@/components/GoogleButton";
import { FindFanLink } from "@/components/FindFanLink";
import { BackButton, LangToggle, Screen, Wordmark, primaryButton } from "@/components/Screen";
import { saveWithGoogle, useFanly } from "@/lib/fanly-store";
import { oauthFailure } from "@/lib/oauth-return";
import { useT } from "@/lib/i18n";

export const Route = createFileRoute("/save")({
  head: () => ({
    meta: [
      { title: "احفظ دردشاتك — Fanly" },
      { name: "description", content: "سجّل بحساب Google لتبقى دردشاتك معك على أي جهاز." },
      { property: "og:title", content: "احفظ دردشاتك — Fanly" },
      { property: "og:description", content: "سجّل بحساب Google لتبقى دردشاتك معك على أي جهاز." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: Save,
});

function Save() {
  const { authReady, account } = useFanly();
  const { t } = useT();
  const [busy, setBusy] = useState(false);
  const [taken, setTaken] = useState(false);

  // Back from Google with a refusal: say why, once.
  useEffect(() => {
    const failure = oauthFailure(window.location.search, window.location.hash);
    if (failure === "taken") setTaken(true);
    else if (failure) toast(t.authError);
  }, [t]);

  function google() {
    if (busy) return;
    setBusy(true);
    saveWithGoogle().catch(() => {
      setBusy(false);
      toast(t.authError);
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
        {!authReady ? null : account === "saved" ? (
          <>
            <h1 className="font-display text-[1.375rem] font-bold leading-snug">{t.savedTitle}</h1>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{t.savedBody}</p>
            <Link to="/chats" className={`${primaryButton} mt-8`}>
              {t.chats}
            </Link>
            <Link to="/account" className="mt-4 block py-2 text-center text-sm text-muted-foreground">
              {t.account}
            </Link>
          </>
        ) : account === "none" ? (
          <>
            <h1 className="font-display text-[1.375rem] font-bold leading-snug">{t.saveTitle}</h1>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{t.nothingToSave}</p>
            <Link to="/pick" className={`${primaryButton} mt-8`}>
              {t.start}
            </Link>
            <Link to="/auth" className="mt-4 py-2 text-center text-sm text-muted-foreground">
              {t.signIn}
            </Link>
          </>
        ) : (
          <>
            <h1 className="font-display text-[1.375rem] font-bold leading-snug">{t.saveTitle}</h1>
            <p className="mt-2 mb-8 text-sm leading-relaxed text-muted-foreground">{t.saveBody}</p>
            {taken ? (
              <p role="alert" className="mb-5 rounded-2xl bg-card px-5 py-4 text-sm leading-relaxed text-foreground/90">
                {t.googleTaken}{" "}
                <Link to="/auth" className="font-bold text-primary">
                  {t.signIn}
                </Link>
              </p>
            ) : null}
            <GoogleButton label={t.googleContinue} disabled={busy} onClick={google} />
            <Link to="/chats" className="mt-4 block py-2 text-center text-sm text-muted-foreground">
              {t.cancel}
            </Link>
          </>
        )}
      </main>
    </Screen>
  );
}
