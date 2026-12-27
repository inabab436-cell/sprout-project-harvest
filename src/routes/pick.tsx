import { createFileRoute, Link } from "@tanstack/react-router";
import { Check } from "lucide-react";
import { Monogram } from "@/components/Monogram";
import { BackButton, LangToggle, Screen, Wordmark, primaryButton } from "@/components/Screen";
import { SuggestArtist } from "@/components/SuggestArtist";
import { ARTISTS } from "@/lib/artists";
import { toggleArtist, useFanly } from "@/lib/fanly-store";
import { artistName, useT } from "@/lib/i18n";
import { MAX_ARTISTS } from "@/lib/selection";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/pick")({
  head: () => ({
    meta: [
      { title: "اختر فنانتك — Fanly" },
      { name: "description", content: "اختر فنانتك المفضلة لنوصلك بمعجب يحبّها مثلك." },
      { property: "og:title", content: "اختر فنانتك — Fanly" },
      { property: "og:description", content: "اختر فنانتك المفضلة لنوصلك بمعجب يحبّها مثلك." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Pick,
});

function Pick() {
  const { favorite, extras } = useFanly();
  const { lang, t } = useT();
  const count = favorite ? 1 + extras.length : 0;
  const full = count >= MAX_ARTISTS;

  return (
    <Screen>
      <header className="flex items-center justify-between px-6 pt-safe">
        <div className="flex items-center gap-2">
          <BackButton to="/" />
          <Wordmark />
        </div>
        <LangToggle />
      </header>

      <main className="flex-1 px-6 pb-44 pt-8">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h1 className="font-display text-[1.375rem] font-bold leading-snug">{t.pickTitle}</h1>
            <p className="mt-1.5 text-sm text-muted-foreground">{t.pickHint}</p>
          </div>
          <SuggestArtist />
        </div>

        <div role="group" aria-label={t.favoriteLabel} className="mt-7 grid grid-cols-2 gap-3">
          {ARTISTS.map((artist) => {
            const selected = favorite === artist.id || extras.includes(artist.id);
            return (
              <button
                key={artist.id}
                type="button"
                aria-pressed={selected}
                disabled={!selected && full}
                onClick={() => toggleArtist(artist.id)}
                className={cn(
                  "relative overflow-hidden rounded-3xl border bg-card text-start outline-hidden transition focus-visible:ring-2 focus-visible:ring-ring active:scale-[0.98]",
                  selected && "border-primary ring-2 ring-primary",
                  full && !selected && "opacity-45",
                )}
              >
                <Monogram artist={artist} className="flex aspect-square w-full rounded-none text-5xl" />
                <span className="block truncate px-3.5 py-3 text-sm font-medium">
                  {artistName(artist, lang)}
                </span>
                {selected ? (
                  <span className="absolute end-2.5 top-2.5 flex size-7 items-center justify-center rounded-full bg-primary text-primary-foreground ring-2 ring-card">
                    <Check className="size-4" strokeWidth={2.25} />
                  </span>
                ) : null}
              </button>
            );
          })}
        </div>
      </main>

      <div className="pointer-events-none fixed inset-x-0 bottom-0 bg-linear-to-t from-background from-60% to-transparent">
        <div className="pointer-events-auto mx-auto w-full max-w-[430px] px-6 pt-8 pb-safe">
          <p
            aria-live="polite"
            className="mx-auto mb-3 flex h-9 w-fit items-center gap-2 rounded-full border bg-card ps-4 pe-1.5 text-sm text-foreground/80 shadow-soft empty:invisible"
          >
            {favorite ? (
              <>
                <span>{t.pickUpTo(MAX_ARTISTS)}</span>
                <span className="rounded-full bg-tint px-2 py-0.5 text-xs font-medium tabular-nums text-secondary-foreground">
                  {t.pickCount(count, MAX_ARTISTS)}
                </span>
              </>
            ) : null}
          </p>
          {favorite ? (
            <Link to="/waiting" className={primaryButton}>
              {t.findFan}
            </Link>
          ) : (
            <button type="button" disabled className={primaryButton}>
              {t.findFan}
            </button>
          )}
        </div>
      </div>
    </Screen>
  );
}
