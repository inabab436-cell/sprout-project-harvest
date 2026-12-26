import { Pencil, Trash2, UserRoundX } from "lucide-react";
import { Drawer, DrawerContent, DrawerDescription, DrawerTitle } from "@/components/ui/drawer";
import type { Message } from "@/lib/fanly-store";
import { useT } from "@/lib/i18n";
import { messageActions, type MessageAction } from "@/lib/message-rules";
import { cn } from "@/lib/utils";

const ICONS = { edit: Pencil, deleteForMe: UserRoundX, deleteForAll: Trash2 } as const;

/** The sheet a long press opens: edit, delete for me, delete for everyone. */
export function MessageActions({
  message,
  onPick,
  onClose,
}: {
  message: Message | null;
  onPick: (action: MessageAction, message: Message) => void;
  onClose: () => void;
}) {
  const { t } = useT();
  const labels: Record<MessageAction, string> = {
    edit: t.edit,
    deleteForMe: t.deleteForMe,
    deleteForAll: t.deleteForAll,
  };
  return (
    <Drawer
      open={message !== null}
      shouldScaleBackground={false}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DrawerContent className="mx-auto max-w-[430px] rounded-t-[1.75rem] border-border bg-card px-4 pb-safe">
        <DrawerTitle className="sr-only">{t.messageOptions}</DrawerTitle>
        {message ? (
          <>
            <DrawerDescription className="mx-1 mt-4 line-clamp-2 rounded-2xl bg-secondary px-4 py-2.5 font-chat text-sm leading-relaxed text-secondary-foreground">
              {message.deleted ? t.deletedMessage : message.text}
            </DrawerDescription>
            <ul className="mt-3 overflow-hidden rounded-2xl border">
              {messageActions(message).map((action) => {
                const Icon = ICONS[action];
                return (
                  <li key={action} className="border-b last:border-b-0">
                    <button
                      type="button"
                      onClick={() => onPick(action, message)}
                      className={cn(
                        "flex h-13 w-full items-center justify-between gap-3 px-4 text-[0.9375rem] font-medium transition active:bg-secondary",
                        action === "deleteForAll" && "text-destructive",
                      )}
                    >
                      {labels[action]}
                      <Icon aria-hidden="true" className="size-5" strokeWidth={1.75} />
                    </button>
                  </li>
                );
              })}
            </ul>
            <button
              type="button"
              onClick={onClose}
              className="mt-3 flex h-12 w-full items-center justify-center rounded-2xl bg-secondary text-sm font-medium text-secondary-foreground transition active:bg-accent"
            >
              {t.cancel}
            </button>
          </>
        ) : null}
      </DrawerContent>
    </Drawer>
  );
}
