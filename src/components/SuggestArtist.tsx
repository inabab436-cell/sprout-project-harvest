import { useState, type FormEvent } from "react";
import { UserRoundPlus } from "lucide-react";
import { toast } from "sonner";
import { primaryButton } from "@/components/Screen";
import { Drawer, DrawerContent, DrawerDescription, DrawerTitle, DrawerTrigger } from "@/components/ui/drawer";
import { suggestArtist } from "@/lib/fanly-store";
import { useT } from "@/lib/i18n";
import { SUGGESTION_MAX, cleanSuggestion } from "@/lib/suggestion";

/** "Suggest an artist": a button that opens a short form; what is sent shows up in the owner's panel. */
export function SuggestArtist() {
  const { t } = useT();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const name = cleanSuggestion(draft);

  function submit(e: FormEvent) {
    e.preventDefault();
    if (busy || name === null) return;
    setBusy(true);
    suggestArtist(name)
      .then((accepted) => {
        toast(accepted ? t.suggestDone : t.suggestLimit);
        if (!accepted) return;
        setDraft("");
        setOpen(false);
      })
      .catch(() => toast(t.actionError))
      .finally(() => setBusy(false));
  }

  return (
    <Drawer open={open} onOpenChange={setOpen} shouldScaleBackground={false}>
      <DrawerTrigger className="inline-flex h-11 shrink-0 items-center gap-1.5 rounded-full bg-blossom px-4 text-sm font-bold text-blossom-foreground shadow-soft transition active:scale-[0.97] active:bg-blossom/90">
        <UserRoundPlus aria-hidden="true" className="size-4.5" strokeWidth={2} />
        {t.suggest}
      </DrawerTrigger>
      <DrawerContent className="mx-auto max-w-[430px] rounded-t-[1.75rem] border-border bg-card px-5 pb-safe">
        <DrawerTitle className="mt-5 font-display text-base font-bold">{t.suggest}</DrawerTitle>
        <DrawerDescription className="mt-1 text-sm leading-relaxed text-muted-foreground">
          {t.suggestHint}
        </DrawerDescription>
        <form onSubmit={submit} className="mt-4 flex flex-col gap-3 pb-2">
          <input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            maxLength={SUGGESTION_MAX}
            aria-label={t.suggestPlaceholder}
            placeholder={t.suggestPlaceholder}
            autoComplete="off"
            enterKeyHint="send"
            className="h-12 rounded-2xl border border-transparent bg-secondary px-4 text-base outline-hidden transition placeholder:text-muted-foreground focus-visible:border-ring focus-visible:bg-card"
          />
          <button type="submit" disabled={busy || name === null} className={primaryButton}>
            {t.suggestSend}
          </button>
        </form>
      </DrawerContent>
    </Drawer>
  );
}
