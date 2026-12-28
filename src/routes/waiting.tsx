import { useEffect, useRef, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Clock, Plus, UserRound, X } from "lucide-react";
import { FOUND_SHOW_MS, MatchFound } from "@/components/MatchFound";
import { Monogram } from "@/components/Monogram";
import { BackButton, Screen, Wordmark, iconButton, primaryButton, quietButton } from "@/components/Screen";
import type { Artist } from "@/lib/artists";
import { getArtist } from "@/lib/artists";
import { cancelMatch, findMatch, useFanly } from "@/lib/fanly-store";
import { artistName, useT } from "@/lib/i18n";
import { nobodyOnline } from "@/lib/search-wait";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/waiting")({
  head: () => ({
    meta: [
      { title: "نبحث عن معجب — Fanly" },
      { name: "description", content: "لحظات ونوصلك بمعجب يحبّ فنانتك نفسها." },
      { property: "og:title", content: "نبحث عن معجب — Fanly" },
      { property: "og:description", content: "لحظات ونوصلك بمعجب يحبّ فنانتك نفسها." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Waiting,
});

/** How often we ask whether another fan has arrived. */
const ASK_EVERY_MS = 2500;

function Waiting() {
  const { ready, favorite, extras, chats } = useFanly();
  const { lang, t } = useT();
  const navigate = useNavigate();
  const [elapsed, setElapsed] = useState(0);
  const [failed, setFailed] = useState(false);
  const [foundChatId, setFoundChatId] = useState<string | null>(null);
  const done = useRef(false);
  const mounted = useRef(false);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  useEffect(() => {
    const timer = setInterval(() => setElapsed((e) => e + 1), 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!ready || done.current) return;
    if (!favorite) {
      done.current = true;
      void navigate({ to: "/pick", replace: true });
      return;
    }
    const pool = [favorite, ...extras];
    let active = true;
    let timer: ReturnType<typeof setTimeout> | undefined;

    async function ask() {
      try {
        const chatId = await findMatch(pool);
        // A match found by a search that was restarted (e.g. after the choice changed) still
        // counts: the chat exists and the other fan is already in it.
        if (chatId && mounted.current && !done.current) {
          done.current = true;
          setFoundChatId(chatId);
          return;
        }
        if (!active) return;
        setFailed(false);
        if (chatId) return;
      } catch {
        if (!active) return;
        setFailed(true);
      }
      timer = setTimeout(() => void ask(), ASK_EVERY_MS);
    }
    void ask();

    return () => {
      active = false;
      clearTimeout(timer);
      // Leaving without a match: stop waiting so nobody is paired with an empty seat.
      if (!done.current) void cancelMatch().catch(() => undefined);
    };
  }, [ready, favorite, extras, navigate]);

  // A fan arrived: show the good news for a moment, then open the chat.
  useEffect(() => {
    if (!foundChatId) return;
    const timer = setTimeout(() => {
      void navigate({ to: "/chat/$chatId", params: { chatId: foundChatId }, replace: true });
    }, FOUND_SHOW_MS);
    return () => clearTimeout(timer);
  }, [foundChatId, navigate]);

  const artists = [favorite, ...extras].flatMap((id): Artist[] => {
    const found = getArtist(id);
    return found ? [found] : [];
  });
  const mm = String(Math.floor(elapsed / 60)).padStart(2, "0");
  const ss = String(elapsed % 60).padStart(2, "0");

  const nobody = !failed && nobodyOnline(elapsed);

  const [lead, ...others] = artists;

  if (foundChatId) {
    const shared = chats.find((chat) => chat.id === foundChatId)?.artistId;
    return <MatchFound artist={(shared ? getArtist(shared) : undefined) ?? lead} />;
  }

  return (
    <Screen className="relative overflow-hidden px-6 pt-safe pb-safe">
      {/* Soft colour drifting behind the whole screen. */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-[34rem]">
        <span className="animate-drift absolute -start-20 top-6 size-64 rounded-full bg-sky/25 blur-3xl" />
        <span className="animate-drift absolute -end-24 top-44 size-72 rounded-full bg-rose/15 blur-3xl [animation-delay:-7s]" />
        <span className="animate-drift absolute start-8 top-80 size-56 rounded-full bg-primary/15 blur-3xl [animation-delay:-3s]" />
      </div>

      <header className="relative flex items-center justify-between">
        <div className="flex items-center gap-2">
          <BackButton to="/pick" />
          <Wordmark />
        </div>
        <Link to="/chats" aria-label={t.stopSearch} className={iconButton}>
          <X className="size-5" strokeWidth={1.75} />
        </Link>
      </header>

      <main className="relative flex flex-1 flex-col items-center justify-center py-4 text-center">
        {/* The chosen artists as a fan of cards, a beam sweeping around them, and the seat
            of the fan we are looking for. */}
        <div aria-hidden="true" className="relative flex h-72 w-full items-center justify-center">
          <span className="absolute size-72 rounded-full border border-primary/10" />
          <span className="absolute size-52 rounded-full border border-dashed border-primary/15" />
          <span className="radar-sweep animate-orbit absolute size-72 rounded-full [--orbit-time:5s]" />
          <span className="animate-ripple absolute size-72 rounded-full border border-primary/25" />

          {others.map((artist, index) => (
            <span
              key={artist.id}
              className={cn(
                "absolute h-40 w-28 overflow-hidden rounded-[1.5rem] opacity-90 shadow-soft ring-4 ring-card",
                index === 0 ? "translate-x-[4.75rem] rotate-[10deg]" : "-translate-x-[4.75rem] -rotate-[10deg]",
              )}
            >
              <Monogram artist={artist} className="flex size-full rounded-none text-4xl" />
            </span>
          ))}

          {lead ? (
            <span className="animate-float relative h-52 w-40 overflow-hidden rounded-[2rem] shadow-soft ring-4 ring-card">
              <Monogram artist={lead} priority className="flex size-full rounded-none text-6xl" />
              <span className="animate-scan absolute inset-x-0 top-0 h-20 bg-linear-to-b from-transparent via-card/50 to-transparent" />
              <span className="absolute inset-x-0 bottom-0 bg-linear-to-t from-foreground/75 to-transparent px-3.5 pb-3 pt-10 text-start text-sm font-bold text-primary-foreground">
                {artistName(lead, lang)}
              </span>
            </span>
          ) : null}

          <span className="absolute bottom-0 z-10 flex h-11 items-center gap-2.5 rounded-full border bg-card/90 ps-1.5 pe-4 shadow-soft backdrop-blur-md">
            <span className="relative flex size-8 items-center justify-center rounded-full bg-tint text-primary">
              <span className="animate-ripple absolute -inset-1.5 rounded-full border border-primary/40" />
              <UserRound className="size-4" strokeWidth={2} />
            </span>
            <span className="flex gap-1">
              <span className="animate-dot size-1.5 rounded-full bg-primary" />
              <span className="animate-dot size-1.5 rounded-full bg-primary [animation-delay:0.2s]" />
              <span className="animate-dot size-1.5 rounded-full bg-primary [animation-delay:0.4s]" />
            </span>
          </span>
        </div>

        <h1
          aria-live="polite"
          className="mt-7 max-w-[19rem] text-balance font-display text-[1.375rem] font-extrabold leading-snug"
        >
          {failed ? t.matchError : nobody ? t.noFansNow : t.searching}
        </h1>
        {failed ? null : (
          <p className="mt-1.5 max-w-[17rem] text-sm leading-relaxed text-muted-foreground">
            {nobody ? t.noFansHint : t.searchingHint}
          </p>
        )}

        <div className="mt-6 w-full rounded-3xl border bg-card/75 p-4 text-start shadow-soft backdrop-blur-md">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-xs text-muted-foreground">{t.waitingTime}</p>
              <p
                dir="ltr"
                role="timer"
                aria-label={t.waitingTime}
                className="mt-1 font-display text-2xl font-extrabold tabular-nums leading-none rtl:text-end ltr:text-start"
              >
                {mm}:{ss}
              </p>
            </div>
            <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-tint text-primary">
              <Clock aria-hidden="true" className="size-5" strokeWidth={1.75} />
            </span>
          </div>
          {artists.length > 0 ? (
            <div className="mt-3.5 border-t pt-3.5">
              <p className="text-xs text-muted-foreground">{t.searchingAmong}</p>
              <ul className="mt-2 flex flex-wrap gap-1.5">
                {artists.map((artist) => (
                  <li
                    key={artist.id}
                    className="inline-flex h-8 items-center gap-1.5 rounded-full bg-secondary ps-1 pe-3 text-xs font-medium text-secondary-foreground"
                  >
                    <Monogram artist={artist} className="size-6 text-[0.625rem]" />
                    {artistName(artist, lang)}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
      </main>

      {nobody ? (
        <div className="relative pb-4">
          <Link to="/pick" className={primaryButton}>
            {t.otherArtist}
          </Link>
        </div>
      ) : extras.length === 0 ? (
        <div className="relative pb-4">
          <Link to="/pick" className={`${quietButton} w-full gap-2`}>
            <Plus aria-hidden="true" className="size-4" strokeWidth={1.75} />
            {t.addMore}
          </Link>
        </div>
      ) : null}
    </Screen>
  );
}
