import { useState, type FormEvent } from "react";
import { toast } from "sonner";
import { primaryButton } from "@/components/Screen";
import { Drawer, DrawerContent, DrawerDescription, DrawerTitle } from "@/components/ui/drawer";
import { nameFan } from "@/lib/fanly-store";
import { useT } from "@/lib/i18n";
import { NICKNAME_MAX } from "@/lib/nickname";

/** Where a fan gives the other fan of a chat a nickname only they will see. */
export function NicknameSheet({
  chatId,
  current,
  open,
  onClose,
}: {
  chatId: string;
  current: string | null;
  open: boolean;
  onClose: () => void;
}) {
  const { t } = useT();
  const [draft, setDraft] = useState(current ?? "");
  const [busy, setBusy] = useState(false);

  function submit(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    nameFan(chatId, draft)
      .then((saved) => {
        toast(saved ? t.nicknameSaved : t.nicknameCleared);
        onClose();
      })
      .catch(() => toast(t.actionError))
      .finally(() => setBusy(false));
  }

  return (
    <Drawer
      open={open}
      shouldScaleBackground={false}
      onOpenChange={(next) => {
        if (!next) onClose();
      }}
    >
      <DrawerContent className="mx-auto max-w-[430px] rounded-t-[1.75rem] border-border bg-card px-5 pb-safe">
        <DrawerTitle className="mt-5 font-display text-base font-bold">{t.nickname}</DrawerTitle>
        <DrawerDescription className="mt-1 text-sm leading-relaxed text-muted-foreground">
          {t.nicknameHint}
        </DrawerDescription>
        <form onSubmit={submit} className="mt-4 flex flex-col gap-3 pb-2">
          <input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            maxLength={NICKNAME_MAX}
            aria-label={t.nickname}
            placeholder={t.nicknamePlaceholder}
            autoComplete="off"
            enterKeyHint="done"
            className="h-12 rounded-2xl border border-transparent bg-secondary px-4 text-base outline-hidden transition placeholder:text-muted-foreground focus-visible:border-ring focus-visible:bg-card"
          />
          <button type="submit" disabled={busy} className={primaryButton}>
            {t.nicknameSave}
          </button>
        </form>
      </DrawerContent>
    </Drawer>
  );
}
