import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft, LogIn, MessageCircle, UserRound } from "lucide-react";
import { Monogram } from "@/components/Monogram";
import { LangToggle, Screen, Wordmark, iconButton, quietButton } from "@/components/Screen";
import { getArtist } from "@/lib/artists";
import { useFanly } from "@/lib/fanly-store";
import { useT } from "@/lib/i18n";
import { cn } from "@/lib/utils";

// The home route ships no og:image, so serve-time hosting can inject the
// project's social preview (explicit og:image or latest screenshot).
export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Fanly — دردشة المعجبين" },
      { name: "description", content: "اختر فنانتك ودردش مع معجب يحبّها مثلك." },
      { property: "og:title", content: "Fanly — دردشة المعجبين" },
      { property: "og:description", content: "اختر فنانتك ودردش مع معجب يحبّها مثلك." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

/** The portraits the home screen leads with. */
const HERO_IDS = ["nancy", "elissa", "sherine"] as const;
function Index() {
  const { chats, authReady, account } = useFanly();
  const { t } = useT();
  const hasChats = chats.some((c) => !c.blocked);
  const saved = account === "saved";
  const signInShown = authReady && !saved;
  const [side1, center, side2] = HERO_IDS.map((id) => getArtist(id));

  return (
    <Screen className="px-6 pt-safe pb-safe">
      <header className="flex items-center justify-between">
        <Wordmark />
        <div className="flex items-center gap-2">
          {hasChats ? (
            <Link
              to="/chats"
              className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-tint px-3 text-xs font-medium text-primary transition active:bg-accent"
            >
              <MessageCircle aria-hidden="true" className="size-4" strokeWidth={1.75} />
              {t.chats}
            </Link>
          ) : null}
          {account === "saved" ? (
            <Link to="/account" aria-label={t.account} className={iconButton}>
              <UserRound className="size-5" strokeWidth={1.75} />
            </Link>
          ) : null}
          <LangToggle />
        </div>
      </header>

      <main className="flex flex-1 flex-col items-center justify-center py-8 text-center">
        {/* One artist in the middle, another on each side. */}
        <div
          role="img"
          aria-label={t.matchLabel}
          className="relative flex size-60 items-center justify-center"
        >
          <span className="absolute inset-0 rounded-full border border-primary/10" />
          <span className="absolute inset-7 rounded-full bg-tint/70" />
          <span className="absolute start-6 top-9 size-3 rounded-full bg-sky" />
          <span className="absolute bottom-10 end-5 size-2.5 rounded-full bg-rose" />
          <span className="absolute bottom-4 start-16 size-2 rounded-full bg-mint" />
          {side1 ? (
            <Monogram artist={side1} className="relative -me-5 size-[4.5rem] text-2xl ring-4 ring-card" />
          ) : null}
          {center ? (
            <Monogram
              artist={center}
              priority
              className="relative z-10 size-28 text-5xl shadow-soft ring-4 ring-card"
            />
          ) : null}
          {side2 ? (
            <Monogram artist={side2} className="relative -ms-5 size-[4.5rem] text-2xl ring-4 ring-card" />
          ) : null}
        </div>

        <h1 className="mt-8 font-display text-[1.625rem] font-extrabold leading-snug">
          {t.homeTitle}
        </h1>
        <p className="mt-2 max-w-[17rem] text-sm leading-relaxed text-muted-foreground">
          {t.homeBody}
        </p>
      </main>

      <div className="pb-4">
        <Link
          to="/pick"
          className="relative inline-flex h-15 w-full items-center justify-center gap-2.5 rounded-2xl bg-bubble px-6 text-[1.0625rem] font-bold text-primary-foreground shadow-glow transition active:scale-[0.98]"
        >
          {saved ? null : (
            <span className="absolute -top-3 end-4 rounded-full border border-primary/15 bg-card px-2.5 py-1 text-[0.6875rem] font-bold leading-none text-primary shadow-soft">
              {t.noSignup}
            </span>
          )}
          <MessageCircle aria-hidden="true" className="size-5" strokeWidth={2} />
          {t.chatNow}
          <ArrowLeft aria-hidden="true" className="size-5 ltr:rotate-180" strokeWidth={1.75} />
        </Link>
        <Link
          to="/auth"
          aria-hidden={signInShown ? undefined : true}
          tabIndex={signInShown ? undefined : -1}
          className={cn(quietButton, "mt-3 w-full", !signInShown && "invisible")}
        >
          <LogIn aria-hidden="true" className="size-4.5 rtl:rotate-180" strokeWidth={1.75} />
          {t.signInYours}
        </Link>
      </div>
    </Screen>
  );
}
