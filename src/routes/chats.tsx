import { createFileRoute, Link } from "@tanstack/react-router";
import { LogIn, Search, UserRound } from "lucide-react";
import { FanAvatar } from "@/components/FanAvatar";
import { FanBadge } from "@/components/FanBadge";
import { BackButton, LangToggle, Screen, Wordmark, iconButton, primaryButton } from "@/components/Screen";
import { SaveNote } from "@/components/SaveNote";
import { getArtist } from "@/lib/artists";
import { useFanly } from "@/lib/fanly-store";
import { fanName, useT } from "@/lib/i18n";

export const Route = createFileRoute("/chats")({
  head: () => ({
    meta: [
      { title: "الدردشات — Fanly" },
      { name: "description", content: "كل دردشاتك مع المعجبين في مكان واحد." },
      { property: "og:title", content: "الدردشات — Fanly" },
      { property: "og:description", content: "كل دردشاتك مع المعجبين في مكان واحد." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: Chats,
});


function Chats() {
  const { ready, authReady, account, favorite, chats, chatsLoaded } = useFanly();
  const { t } = useT();
  const visible = chats.filter((c) => !c.blocked);
  const settled = ready && authReady && (account === "none" || chatsLoaded);
  const timeFormat = new Intl.DateTimeFormat(t.timeLocale, { hour: "numeric", minute: "2-digit" });

  return (
    <Screen>
      <header className="flex items-center justify-between px-6 pt-safe">
        <div className="flex items-center gap-2">
          <BackButton to="/" fixed />
          <Wordmark />
        </div>
        <div className="flex items-center gap-2">
          <LangToggle />
          {account === "saved" ? (
            <Link to="/account" aria-label={t.account} className={iconButton}>
              <UserRound className="size-5" strokeWidth={1.75} />
            </Link>
          ) : authReady ? (
            <Link to="/auth" aria-label={t.signIn} className={iconButton}>
              <LogIn className="size-5 rtl:rotate-180" strokeWidth={1.75} />
            </Link>
          ) : null}
        </div>
      </header>

      <main className="flex-1 px-6 pb-36 pt-8">
        <h1 className="font-display text-[1.375rem] font-bold leading-snug">{t.chats}</h1>

        {visible.length > 0 && account === "guest" ? (
          <SaveNote className="mt-5" text={t.guestNoteList} />
        ) : null}

        {!settled ? null : visible.length === 0 ? (
          <p className="mt-6 rounded-3xl border border-dashed px-6 py-14 text-center text-sm leading-loose text-muted-foreground">
            {t.noChats1}
            <br />
            {t.noChats2}
          </p>
        ) : (
          <ul className="mt-6 flex flex-col gap-2.5">
            {visible.map((chat) => {
              const artist = getArtist(chat.artistId);
              if (!artist) return null;
              const last = chat.last;
              return (
                <li key={chat.id}>
                  <Link
                    to="/chat/$chatId"
                    params={{ chatId: chat.id }}
                    className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1.5 rounded-3xl border bg-card px-4 py-3.5 transition active:scale-[0.99] active:bg-secondary"
                  >
                    <FanAvatar alias={chat.alias} className="row-span-2 size-11" />
                    <span className="flex min-w-0 items-center gap-2">
                      <span className="min-w-0 truncate text-[0.9375rem] font-bold">{fanName(chat, t)}</span>
                      <FanBadge artist={artist} className="min-w-0 shrink-0" />
                    </span>
                    <span dir="ltr" className="pt-0.5 text-xs tabular-nums text-muted-foreground">
                      {timeFormat.format(last?.at ?? chat.createdAt)}
                    </span>
                    <span className="col-span-2 col-start-2 block truncate text-sm text-muted-foreground">
                      {last
                        ? last.deleted
                          ? t.deletedMessage
                          : last.mine
                            ? t.youPrefix(last.text)
                            : last.text
                        : t.noMessages}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </main>

      <div className="pointer-events-none fixed inset-x-0 bottom-0 bg-linear-to-t from-background from-60% to-transparent">
        <div className="pointer-events-auto mx-auto w-full max-w-[430px] px-6 pt-8 pb-safe">
          {favorite ? (
            <Link to="/waiting" className={primaryButton}>
              <Search aria-hidden="true" className="size-5" strokeWidth={2} />
              {t.findFan}
            </Link>
          ) : (
            <Link to="/pick" className={primaryButton}>
              <Search aria-hidden="true" className="size-5" strokeWidth={2} />
              {t.findFan}
            </Link>
          )}
        </div>
      </div>
    </Screen>
  );
}
