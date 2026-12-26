import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import type { Person } from "@/lib/fanly-admin-rows";
import { panelAccountsFn } from "@/lib/fanly-admin.functions";
import { useT } from "@/lib/i18n";
import { PersonSheet } from "./PersonSheet";
import { Note, StateBadge, panelCard, smallButton, useDateFormat } from "./parts";

/** Saved accounts only: a guest has no account to list. */
export function AdminAccounts() {
  const { t } = useT();
  const date = useDateFormat();
  const load = useServerFn(panelAccountsFn);
  const [person, setPerson] = useState<Person | null>(null);
  const query = useQuery({ queryKey: ["panel", "accounts"], queryFn: () => load() });

  if (query.isError) return <Note>{t.admin.loadFailed}</Note>;
  const accounts = query.data;
  if (!accounts) return null;
  if (accounts.length === 0) return <Note>{t.admin.empty}</Note>;

  return (
    <>
      <ul className="flex flex-col gap-2.5">
        {accounts.map((account) => (
          <li key={account.user_id} className={`${panelCard} grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3`}>
            <div className="min-w-0">
              <p dir="ltr" className="truncate text-start text-sm font-bold">
                {account.email ?? account.user_id}
              </p>
              <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
                {account.online ? (
                  <span className="inline-flex items-center gap-1 font-medium text-mint">
                    <span className="size-1.5 rounded-full bg-mint" />
                    {t.admin.online}
                  </span>
                ) : null}
                <span>{t.admin.chatsCount(account.chats)}</span>
                {account.created_at ? <span>{t.admin.joined(date(account.created_at))}</span> : null}
              </p>
              {account.last_sign_in_at ? (
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {t.admin.lastSignIn(date(account.last_sign_in_at))}
                </p>
              ) : null}
              <StateBadge bannedUntil={account.banned_until} className="mt-1.5" />
            </div>
            <button
              type="button"
              className={smallButton}
              onClick={() =>
                setPerson({
                  userId: account.user_id,
                  label: account.email ?? account.user_id,
                  email: account.email,
                  guest: false,
                  bannedUntil: account.banned_until,
                })
              }
            >
              {t.admin.manage}
            </button>
          </li>
        ))}
      </ul>
      <PersonSheet person={person} onClose={() => setPerson(null)} />
    </>
  );
}
