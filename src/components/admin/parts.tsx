import type { ReactNode } from "react";
import { useNow } from "@/hooks/use-now";
import type { Member, Person } from "@/lib/fanly-admin-rows";
import { useT, type Strings } from "@/lib/i18n";
import { restrictionState } from "@/lib/restriction";
import { cn } from "@/lib/utils";

export const smallButton =
  "inline-flex h-9 items-center justify-center gap-1.5 rounded-xl bg-secondary px-3 text-xs font-medium text-secondary-foreground transition active:bg-accent disabled:opacity-50";

export const panelCard = "rounded-3xl border bg-card p-4";

export function useDateFormat() {
  const { t } = useT();
  const format = new Intl.DateTimeFormat(t.timeLocale, { dateStyle: "medium", timeStyle: "short" });
  return (iso: string | null) => (iso ? format.format(Date.parse(iso)) : "");
}

export function memberPerson(member: Member, t: Strings): Person {
  return {
    userId: member.user_id,
    label: t.admin.fanNo(member.alias_no),
    email: member.email,
    guest: member.guest,
    bannedUntil: member.banned_until,
  };
}

/** Restricted or banned, when the fan is; nothing otherwise. */
export function StateBadge({ bannedUntil, className }: { bannedUntil: string | null; className?: string }) {
  const { t } = useT();
  const now = useNow();
  const date = useDateFormat();
  if (now === null) return null;
  const state = restrictionState(bannedUntil, now);
  if (state === "free") return null;
  return (
    <span
      className={cn(
        "inline-flex h-6 items-center rounded-full bg-destructive/10 px-2.5 text-[0.6875rem] font-medium text-destructive",
        className,
      )}
    >
      {state === "permanent" ? t.admin.banned : t.admin.restrictedUntil(date(bannedUntil))}
    </span>
  );
}

export function Note({ children }: { children: ReactNode }) {
  return (
    <p className="rounded-3xl border border-dashed px-6 py-10 text-center text-sm leading-relaxed text-muted-foreground">
      {children}
    </p>
  );
}
