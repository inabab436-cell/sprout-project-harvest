import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { Ban, ChevronRight, EllipsisVertical, Flag, Heart, Pencil, Search } from "lucide-react";
import { PeerStatus } from "@/components/chat/PeerStatus";
import { FanAvatar } from "@/components/FanAvatar";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useT } from "@/lib/i18n";

const ghostButton =
  "inline-flex size-10 shrink-0 items-center justify-center rounded-full text-foreground/80 outline-hidden transition active:bg-secondary focus-visible:ring-2 focus-visible:ring-ring";

const menuItem = "h-11 gap-3 rounded-xl px-3 text-[0.9375rem] font-medium [&>svg]:size-[1.125rem]";

/** Top of a chat: the way back, who the other fan is, and report / block behind one menu. */
export function ChatHeader({
  alias,
  fanNo,
  typing,
  seenAt,
  now,
  reported,
  shared,
  findTo,
  onRename,
  onReport,
  onBlock,
}: {
  alias: string;
  /** The fan's number in this chat: it picks their colour. */
  fanNo: string;
  typing: boolean;
  seenAt: number | null;
  now: number | null;
  reported: boolean;
  /** What both fans love, shown on the badge under the picture. */
  shared: string;
  /** Where "find a fan" leads. */
  findTo: "/waiting" | "/pick";
  /** Opens the sheet where this fan names the other one. */
  onRename: () => void;
  onReport: () => void;
  onBlock: () => void;
}) {
  const { t } = useT();
  const [asking, setAsking] = useState<"report" | "block" | null>(null);

  return (
    <header className="relative z-10 flex items-center gap-1 border-b border-border/70 bg-card px-2 pb-2.5 pt-safe">
      <Link to="/chats" aria-label={t.backToChats} className={ghostButton}>
        <ChevronRight className="size-6 ltr:rotate-180" strokeWidth={2} />
      </Link>
      <FanAvatar alias={fanNo} className="size-10" />
      <div className="flex min-w-0 flex-1 flex-col ps-2">
        <p className="truncate font-display text-base font-bold leading-snug">{alias}</p>
        {typing ? (
          <p className="flex h-5 items-center gap-1.5 text-xs font-medium text-primary">
            {t.typing}
            <span aria-hidden="true" className="flex gap-0.5 pt-1">
              <span className="animate-dot size-1 rounded-full bg-primary" />
              <span className="animate-dot size-1 rounded-full bg-primary [animation-delay:0.2s]" />
              <span className="animate-dot size-1 rounded-full bg-primary [animation-delay:0.4s]" />
            </span>
          </p>
        ) : (
          <PeerStatus seenAt={seenAt} now={now} />
        )}
      </div>

      <Link
        to={findTo}
        aria-label={t.findFan}
        className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full bg-tint px-3 text-[0.8125rem] font-bold text-primary transition active:scale-[0.97] active:bg-accent"
      >
        <Search aria-hidden="true" className="size-4" strokeWidth={2} />
        <span className="max-[379px]:hidden">{t.findFan}</span>
      </Link>

      <DropdownMenu dir={t.dir}>
        <DropdownMenuTrigger aria-label={t.more} className={ghostButton}>
          <EllipsisVertical className="size-5" strokeWidth={2} />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" sideOffset={6} className="min-w-44 rounded-2xl p-1.5 shadow-soft">
          <DropdownMenuItem className={menuItem} onSelect={onRename}>
            <Pencil aria-hidden="true" strokeWidth={1.75} />
            {t.nickname}
          </DropdownMenuItem>
          <DropdownMenuItem className={menuItem} onSelect={() => setAsking("report")}>
            <Flag aria-hidden="true" strokeWidth={1.75} />
            {t.report}
          </DropdownMenuItem>
          <DropdownMenuItem
            className={`${menuItem} text-destructive focus:text-destructive`}
            onSelect={() => setAsking("block")}
          >
            <Ban aria-hidden="true" strokeWidth={1.75} />
            {t.block}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      {/* Hangs from under the picture, half over the messages. */}
      <p className="absolute start-12 top-full flex h-6 max-w-[70%] -translate-y-1/3 items-center gap-1.5 rounded-full border border-border/70 bg-card ps-2 pe-2.5 text-[0.6875rem] font-medium text-secondary-foreground shadow-xs">
        <Heart aria-hidden="true" className="size-3 shrink-0 fill-rose text-rose" strokeWidth={1.75} />
        <span className="truncate">{shared}</span>
      </p>

      <AlertDialog
        open={asking !== null}
        onOpenChange={(open) => {
          if (!open) setAsking(null);
        }}
      >
        <AlertDialogContent className="max-w-[22rem] rounded-3xl border-border bg-card">
          <AlertDialogHeader>
            <AlertDialogTitle className="font-display text-base font-bold">
              {asking === "block" ? t.blockTitle(alias) : t.reportTitle(alias)}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {asking === "block" ? t.blockBody : reported ? t.reportedBefore : t.reportBody}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="h-11 rounded-2xl border-border bg-transparent">{t.cancel}</AlertDialogCancel>
            {asking === "block" ? (
              <AlertDialogAction
                className="h-11 rounded-2xl bg-destructive text-destructive-foreground hover:bg-destructive/90"
                onClick={onBlock}
              >
                {t.block}
              </AlertDialogAction>
            ) : (
              <AlertDialogAction className="h-11 rounded-2xl" disabled={reported} onClick={onReport}>
                {t.report}
              </AlertDialogAction>
            )}
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </header>
  );
}
