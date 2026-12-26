import { Link } from "@tanstack/react-router";
import { Search } from "lucide-react";
import { useFanly } from "@/lib/fanly-store";
import { useT } from "@/lib/i18n";
import { cn } from "@/lib/utils";

/** "Find a fan" for a screen's top bar: starts a search, or the artist choice when none is chosen yet. `full` keeps the label at every width. */
export function FindFanLink({ className, full = false }: { className?: string; full?: boolean }) {
  const { favorite } = useFanly();
  const { t } = useT();
  return (
    <Link
      to={favorite ? "/waiting" : "/pick"}
      aria-label={t.findFan}
      className={cn(
        "inline-flex h-10 shrink-0 items-center gap-1.5 rounded-xl bg-tint px-3 text-xs font-bold text-primary transition active:scale-[0.97] active:bg-accent",
        className,
      )}
    >
      <Search aria-hidden="true" className="size-4" strokeWidth={2} />
      <span className={full ? undefined : "max-[400px]:hidden"}>{t.findFan}</span>
    </Link>
  );
}
