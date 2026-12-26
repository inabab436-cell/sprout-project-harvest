import { useT } from "@/lib/i18n";
import { isOnline, sameDay } from "@/lib/presence";
import { cn } from "@/lib/utils";

/** Green dot and "online now", or red dot and when the other fan was last here. */
export function PeerStatus({ seenAt, now }: { seenAt: number | null; now: number | null }) {
  const { t } = useT();
  if (seenAt === null || now === null) return <span aria-hidden="true" className="block h-5" />;

  const online = isOnline(seenAt, now);
  const when = new Intl.DateTimeFormat(
    t.timeLocale,
    sameDay(seenAt, now)
      ? { hour: "numeric", minute: "2-digit" }
      : { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" },
  ).format(seenAt);

  return (
    <p className="flex h-5 max-w-full items-center gap-1.5 text-xs text-muted-foreground">
      <span
        aria-hidden="true"
        className={cn("size-2 shrink-0 rounded-full", online ? "bg-online" : "bg-destructive")}
      />
      <span className="truncate">{online ? t.onlineNow : t.lastSeen(when)}</span>
    </p>
  );
}
