import type { CSSProperties } from "react";
import { Heart, UserRound } from "lucide-react";
import { Monogram } from "@/components/Monogram";
import { Screen, Wordmark } from "@/components/Screen";
import type { Artist } from "@/lib/artists";
import { artistName, useT } from "@/lib/i18n";

/** How long the "we found a fan" moment stays before the chat opens. */
export const FOUND_SHOW_MS = 1800;

type Piece = { left: number; delay: number; time: number; drift: number; spin: number; look: string };

/** The falling paper: fixed places and timings, so every draw is the same. */
const PIECES: readonly Piece[] = [
  { left: 4, delay: 0, time: 1.7, drift: 18, spin: 540, look: "h-3 w-1.5 rounded-xs bg-primary" },
  { left: 11, delay: 0.25, time: 1.5, drift: -12, spin: -420, look: "size-2 rounded-full bg-rose" },
  { left: 17, delay: 0.1, time: 1.8, drift: 26, spin: 620, look: "h-2.5 w-2.5 rounded-xs bg-gold" },
  { left: 24, delay: 0.4, time: 1.4, drift: -20, spin: 380, look: "h-3 w-1.5 rounded-xs bg-sky" },
  { left: 30, delay: 0.05, time: 1.6, drift: 10, spin: -560, look: "size-2 rounded-full bg-mint" },
  { left: 37, delay: 0.3, time: 1.7, drift: -28, spin: 480, look: "h-3 w-1.5 rounded-xs bg-rose" },
  { left: 43, delay: 0.15, time: 1.5, drift: 22, spin: -640, look: "h-2.5 w-2.5 rounded-xs bg-primary" },
  { left: 50, delay: 0.45, time: 1.6, drift: -8, spin: 520, look: "size-2 rounded-full bg-gold" },
  { left: 56, delay: 0, time: 1.8, drift: 30, spin: -400, look: "h-3 w-1.5 rounded-xs bg-mint" },
  { left: 63, delay: 0.35, time: 1.4, drift: -24, spin: 600, look: "h-2.5 w-2.5 rounded-xs bg-sky" },
  { left: 69, delay: 0.2, time: 1.7, drift: 14, spin: -500, look: "size-2 rounded-full bg-primary" },
  { left: 76, delay: 0.5, time: 1.5, drift: -16, spin: 440, look: "h-3 w-1.5 rounded-xs bg-gold" },
  { left: 82, delay: 0.1, time: 1.6, drift: 24, spin: -620, look: "h-2.5 w-2.5 rounded-xs bg-rose" },
  { left: 88, delay: 0.3, time: 1.8, drift: -30, spin: 560, look: "size-2 rounded-full bg-sky" },
  { left: 94, delay: 0.05, time: 1.5, drift: 8, spin: -460, look: "h-3 w-1.5 rounded-xs bg-mint" },
  { left: 8, delay: 0.6, time: 1.4, drift: 20, spin: 500, look: "size-2 rounded-full bg-sky" },
  { left: 34, delay: 0.65, time: 1.5, drift: -14, spin: -520, look: "h-3 w-1.5 rounded-xs bg-gold" },
  { left: 60, delay: 0.7, time: 1.4, drift: 16, spin: 460, look: "size-2 rounded-full bg-rose" },
  { left: 85, delay: 0.6, time: 1.5, drift: -22, spin: -580, look: "h-2.5 w-2.5 rounded-xs bg-primary" },
];

function pieceStyle(piece: Piece): CSSProperties & Record<`--confetti-${string}`, string> {
  return {
    left: `${piece.left}%`,
    "--confetti-delay": `${piece.delay}s`,
    "--confetti-time": `${piece.time}s`,
    "--confetti-drift": `${piece.drift}px`,
    "--confetti-spin": `${piece.spin}deg`,
  };
}

/** The short moment between the search ending and the chat opening. */
export function MatchFound({ artist }: { artist: Artist | undefined }) {
  const { lang, t } = useT();

  return (
    <Screen className="relative overflow-hidden px-6 pt-safe pb-safe">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <span className="animate-drift absolute -start-20 top-10 size-72 rounded-full bg-sky/30 blur-3xl" />
        <span className="animate-drift absolute -end-24 top-56 size-80 rounded-full bg-rose/20 blur-3xl [animation-delay:-7s]" />
        <span className="animate-drift absolute start-6 bottom-10 size-64 rounded-full bg-primary/20 blur-3xl [animation-delay:-3s]" />
      </div>

      <div aria-hidden="true" dir="ltr" className="pointer-events-none absolute inset-0 z-30 overflow-hidden">
        {PIECES.map((piece) => (
          <span
            key={`${piece.left}-${piece.delay}`}
            style={pieceStyle(piece)}
            className={`animate-confetti absolute top-0 ${piece.look}`}
          />
        ))}
      </div>

      <header className="relative flex items-center justify-center">
        <Wordmark />
      </header>

      <main
        role="status"
        aria-live="polite"
        className="relative flex flex-1 flex-col items-center justify-center py-4 text-center"
      >
        <div aria-hidden="true" className="relative flex h-64 w-full items-center justify-center">
          <span className="animate-ripple absolute size-64 rounded-full border border-primary/30 [animation-duration:1.8s]" />
          <span className="animate-ripple absolute size-64 rounded-full border border-primary/20 [animation-delay:0.6s] [animation-duration:1.8s]" />

          {/* You, through your artist, and the fan who just arrived, meeting in the middle. */}
          <span className="animate-meet-start relative z-10 -me-5 size-32 overflow-hidden rounded-full shadow-soft ring-4 ring-card">
            {artist ? (
              <Monogram artist={artist} priority className="flex size-full rounded-none text-5xl" />
            ) : null}
          </span>
          {/* The other fan has no picture of their own: they appear as a fan of the same artist. */}
          <span className="animate-meet-end relative size-32">
            <span className="flex size-full items-center justify-center overflow-hidden rounded-full bg-tint text-primary shadow-soft ring-4 ring-card">
              {artist ? (
                <Monogram artist={artist} className="flex size-full rounded-none text-5xl" />
              ) : (
                <UserRound className="size-14" strokeWidth={1.5} />
              )}
            </span>
            {artist ? (
              <span className="absolute -bottom-1 end-1 flex size-9 items-center justify-center rounded-full bg-card text-primary shadow-soft ring-2 ring-card">
                <UserRound className="size-5" strokeWidth={1.75} />
              </span>
            ) : null}
          </span>
          <span className="animate-pop absolute z-20 flex size-12 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-soft ring-4 ring-card">
            <Heart className="size-5 fill-current" strokeWidth={0} />
          </span>
        </div>

        <h1 className="animate-rise mt-8 flex items-center justify-center gap-2 font-display text-[2rem] font-extrabold leading-tight">
          <span aria-hidden="true" className="animate-pop text-[1.75rem]">
            🎉
          </span>
          {t.foundFan}
          <span aria-hidden="true" className="animate-pop -scale-x-100 text-[1.75rem]">
            🎉
          </span>
        </h1>
        {artist ? (
          <p className="animate-rise mt-3 rounded-full bg-tint px-4 py-2 text-sm text-secondary-foreground [animation-delay:0.12s]">
            {t.bothLove(artistName(artist, lang))}
          </p>
        ) : null}

        <p className="animate-rise mt-8 text-sm text-muted-foreground [animation-delay:0.2s]">
          {t.openingChat}
        </p>
        <span
          aria-hidden="true"
          className="mt-3 block h-1 w-40 overflow-hidden rounded-full bg-secondary"
        >
          <span
            className="animate-fill block h-full origin-left rounded-full bg-primary rtl:origin-right"
            style={{ animationDuration: `${FOUND_SHOW_MS}ms` }}
          />
        </span>
      </main>
    </Screen>
  );
}
