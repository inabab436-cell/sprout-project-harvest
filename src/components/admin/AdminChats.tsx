import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ChevronRight } from "lucide-react";
import { getArtist } from "@/lib/artists";
import type { AdminChat, Person } from "@/lib/fanly-admin-rows";
import { panelChatsFn, panelMessagesFn } from "@/lib/fanly-admin.functions";
import { artistName, useT } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { PersonSheet } from "./PersonSheet";
import { Note, StateBadge, memberPerson, panelCard, smallButton, useDateFormat } from "./parts";

export function AdminChats({ chatId }: { chatId: string | undefined }) {
  const { lang, t } = useT();
  const date = useDateFormat();
  const load = useServerFn(panelChatsFn);
  const query = useQuery({ queryKey: ["panel", "chats"], queryFn: () => load() });

  if (query.isError) return <Note>{t.admin.loadFailed}</Note>;
  const chats = query.data;
  if (!chats) return null;
  const open = chatId ? chats.find((c) => c.chat_id === chatId) : undefined;
  if (open) return <ChatDetail chat={open} />;
  if (chats.length === 0) return <Note>{t.admin.empty}</Note>;

  return (
    <ul className="flex flex-col gap-2.5">
      {chats.map((chat) => {
        const artist = getArtist(chat.artist_id);
        return (
          <li key={chat.chat_id}>
            <Link
              to="/admin"
              search={{ tab: "chats", chat: chat.chat_id }}
              className={`${panelCard} block transition active:bg-secondary`}
            >
              <span className="flex items-baseline justify-between gap-3">
                <span className="truncate text-sm font-bold">
                  {chat.members.map((m) => t.admin.fanNo(m.alias_no)).join(" · ")}
                </span>
                <span dir="ltr" className="shrink-0 text-xs tabular-nums text-muted-foreground">
                  {date(chat.last_at ?? chat.created_at)}
                </span>
              </span>
              <span className="mt-1 block truncate text-sm text-muted-foreground">
                {chat.last_body ?? t.noMessages}
              </span>
              <span className="mt-2 flex items-center gap-2 text-xs text-muted-foreground">
                <span className="rounded-full bg-tint px-2.5 py-0.5 font-medium text-secondary-foreground">
                  {artist ? artistName(artist, lang) : chat.artist_id}
                </span>
                {t.admin.messagesCount(chat.message_count)}
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

function ChatDetail({ chat }: { chat: AdminChat }) {
  const { t } = useT();
  const date = useDateFormat();
  const load = useServerFn(panelMessagesFn);
  const [person, setPerson] = useState<Person | null>(null);
  const query = useQuery({
    queryKey: ["panel", "messages", chat.chat_id],
    queryFn: () => load({ data: { chatId: chat.chat_id } }),
  });
  const first = chat.members[0]?.user_id;

  return (
    <div className="flex flex-col gap-3">
      <Link to="/admin" search={{ tab: "chats" }} className={`${smallButton} self-start`}>
        <ChevronRight aria-hidden="true" className="size-4 ltr:rotate-180" strokeWidth={1.75} />
        {t.admin.back}
      </Link>

      <ul className="flex flex-col gap-2">
        {chat.members.map((member) => (
          <li key={member.user_id} className={`${panelCard} grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3`}>
            <div className="min-w-0">
              <p className="text-sm font-bold">{t.admin.fanNo(member.alias_no)}</p>
              <p dir={member.email ? "ltr" : undefined} className="truncate text-start text-xs text-muted-foreground">
                {member.email ?? t.admin.guest}
              </p>
              <StateBadge bannedUntil={member.banned_until} className="mt-1.5" />
            </div>
            <button type="button" className={smallButton} onClick={() => setPerson(memberPerson(member, t))}>
              {t.admin.manage}
            </button>
          </li>
        ))}
      </ul>

      {query.isError ? (
        <Note>{t.admin.loadFailed}</Note>
      ) : query.data?.length === 0 ? (
        <Note>{t.noMessages}</Note>
      ) : (
        <ol className="flex flex-col gap-2">
          {query.data?.map((message) => {
            const sender = chat.members.find((m) => m.user_id === message.sender_id);
            const mine = message.sender_id === first;
            return (
              <li key={message.id} className={cn("flex flex-col", mine ? "items-start" : "items-end")}>
                <p
                  className={cn(
                    "max-w-[82%] whitespace-pre-wrap break-words rounded-[1.375rem] px-4 py-2.5 font-chat text-sm leading-[1.75]",
                    mine ? "bg-tint text-secondary-foreground" : "border bg-card",
                  )}
                >
                  {message.body}
                </p>
                <span className="mt-1 px-2 text-[0.6875rem] text-muted-foreground">
                  {t.admin.fanNo(sender?.alias_no ?? null)} · <span dir="ltr">{date(message.created_at)}</span>
                </span>
              </li>
            );
          })}
        </ol>
      )}

      <PersonSheet person={person} onClose={() => setPerson(null)} />
    </div>
  );
}
