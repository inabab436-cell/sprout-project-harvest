import type { Artist } from "@/lib/artists";
import { Monogram } from "@/components/Monogram";
import { artistName, useT } from "@/lib/i18n";
import { cn } from "@/lib/utils";

/** How another fan is shown: no picture of their own, only whose fan they are. */
export function FanBadge({ artist, className }: { artist: Artist; className?: string }) {
  const { lang, t } = useT();
  return (
    <span
      className={cn(
        "inline-flex h-6 max-w-full items-center gap-1.5 rounded-full bg-tint ps-0.5 pe-2.5 text-[0.6875rem] font-medium text-secondary-foreground",
        className,
      )}
    >
      <Monogram artist={artist} className="size-5 text-[0.5rem]" />
      <span className="truncate">{t.fanOf(artistName(artist, lang))}</span>
    </span>
  );
}
