import { useState, type FormEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useNow } from "@/hooks/use-now";
import type { Person } from "@/lib/fanly-admin-rows";
import { panelDeleteFn, panelEditEmailFn, panelRestrictFn } from "@/lib/fanly-admin.functions";
import { useT } from "@/lib/i18n";
import { restrictionState, type Restriction } from "@/lib/restriction";
import { StateBadge, smallButton } from "./parts";

/** Everything the owner can do to one fan: restrict, ban, lift, edit the email, delete. */
export function PersonSheet({ person, onClose }: { person: Person | null; onClose: () => void }) {
  const { t } = useT();
  return (
    <Dialog open={person !== null} onOpenChange={(open) => (open ? undefined : onClose())}>
      <DialogContent className="max-w-[22rem] rounded-3xl border-border bg-card">
        {person ? (
          <>
            <DialogHeader>
              <DialogTitle className="font-display text-base font-bold">{person.label}</DialogTitle>
              <DialogDescription dir={person.email ? "ltr" : undefined} className="break-all">
                {person.email ?? t.admin.guest}
              </DialogDescription>
            </DialogHeader>
            <PersonActions key={person.userId} person={person} onClose={onClose} />
          </>
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

function PersonActions({ person, onClose }: { person: Person; onClose: () => void }) {
  const { t } = useT();
  const now = useNow();
  const queryClient = useQueryClient();
  const restrict = useServerFn(panelRestrictFn);
  const editEmail = useServerFn(panelEditEmailFn);
  const remove = useServerFn(panelDeleteFn);
  const [email, setEmail] = useState(person.email ?? "");
  const [sure, setSure] = useState(false);

  const finish = {
    onSuccess: async () => {
      toast(t.admin.done);
      await queryClient.invalidateQueries({ queryKey: ["panel"] });
      onClose();
    },
    onError: () => {
      toast(t.admin.failed);
    },
  };
  const restriction = useMutation({
    mutationFn: (kind: Restriction) => restrict({ data: { userId: person.userId, restriction: kind } }),
    ...finish,
  });
  const emailChange = useMutation({
    mutationFn: () => editEmail({ data: { userId: person.userId, email: email.trim() } }),
    ...finish,
  });
  const removal = useMutation({
    mutationFn: () => remove({ data: { userId: person.userId } }),
    ...finish,
  });
  const busy = restriction.isPending || emailChange.isPending || removal.isPending;
  const restricted = now !== null && restrictionState(person.bannedUntil, now) !== "free";

  function saveEmail(event: FormEvent) {
    event.preventDefault();
    if (!busy) emailChange.mutate();
  }

  return (
    <div className="flex flex-col gap-4">
      <StateBadge bannedUntil={person.bannedUntil} className="self-start" />

      <div className="grid grid-cols-3 gap-2">
        <button type="button" disabled={busy} className={smallButton} onClick={() => restriction.mutate("day")}>
          {t.admin.restrictDay}
        </button>
        <button type="button" disabled={busy} className={smallButton} onClick={() => restriction.mutate("week")}>
          {t.admin.restrictWeek}
        </button>
        <button type="button" disabled={busy} className={smallButton} onClick={() => restriction.mutate("month")}>
          {t.admin.restrictMonth}
        </button>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          disabled={busy}
          className={`${smallButton} bg-destructive/10 text-destructive`}
          onClick={() => restriction.mutate("permanent")}
        >
          {t.admin.banForever}
        </button>
        <button
          type="button"
          disabled={busy || !restricted}
          className={smallButton}
          onClick={() => restriction.mutate("none")}
        >
          {t.admin.lift}
        </button>
      </div>

      {person.guest ? null : (
        <form onSubmit={saveEmail} className="flex gap-2">
          <input
            type="email"
            dir="ltr"
            required
            aria-label={t.admin.email}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="h-9 min-w-0 flex-1 rounded-xl border bg-card px-3 text-sm outline-hidden focus-visible:border-ring"
          />
          <button type="submit" disabled={busy || email.trim() === (person.email ?? "")} className={smallButton}>
            {t.admin.save}
          </button>
        </form>
      )}

      <div className="border-t pt-4">
        <p className="mb-2 text-xs leading-relaxed text-muted-foreground">{t.admin.deleteNote}</p>
        <button
          type="button"
          disabled={busy}
          className={`${smallButton} w-full ${sure ? "bg-destructive text-destructive-foreground active:bg-destructive/90" : "text-destructive"}`}
          onClick={() => (sure ? removal.mutate() : setSure(true))}
        >
          {sure ? t.admin.deleteSure : t.admin.deleteAccount}
        </button>
      </div>
    </div>
  );
}
