import { useEffect, useRef, useState, type FormEvent } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowUp, Check, Pencil, X } from "lucide-react";
import { toast } from "sonner";
import { ChatHeader } from "@/components/chat/ChatHeader";
import { MessageActions } from "@/components/chat/MessageActions";
import { MessageList } from "@/components/chat/MessageList";
import { NicknameSheet } from "@/components/chat/NicknameSheet";
import { Screen, primaryButton } from "@/components/Screen";
import { SaveNote } from "@/components/SaveNote";
import { getArtist } from "@/lib/artists";
import {
  blockChat,
  deleteMessage,
  editMessage,
  markRead,
  notifyTyping,
  openChat,
  refreshPresence,
  reportChat,
  sendMessage,
  useFanly,
  type Message,
} from "@/lib/fanly-store";
import { artistName, fanName, useT } from "@/lib/i18n";
import type { MessageAction } from "@/lib/message-rules";

export const Route = createFileRoute("/chat/$chatId")({
  head: () => ({
    meta: [
      { title: "دردشة — Fanly" },
      { name: "description", content: "دردشة مع معجب يحبّ فنانتك نفسها." },
      { property: "og:title", content: "دردشة — Fanly" },
      { property: "og:description", content: "دردشة مع معجب يحبّ فنانتك نفسها." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: ChatScreen,
});

/** How often the chat asks whether the other fan is still here. */
const PRESENCE_EVERY_MS = 30_000;

function ChatScreen() {
  const { chatId } = Route.useParams();
  const { authReady, account, userId, favorite, chats, chatsLoaded } = useFanly();
  const { lang, t } = useT();
  const navigate = useNavigate();
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [held, setHeld] = useState<Message | null>(null);
  const [editing, setEditing] = useState<Message | null>(null);
  const [now, setNow] = useState<number | null>(null);
  const [naming, setNaming] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  const chat = chats.find((c) => c.id === chatId && !c.blocked);
  const artist = getArtist(chat?.artistId);
  const count = chat?.messages.length ?? 0;
  const typing = chat?.typing ?? false;
  const newestTheirs = chat?.messages.findLast((m) => m.from === "them")?.id;

  // Load the history, and catch up whenever the fan comes back to the tab.
  useEffect(() => {
    if (!userId) return;
    const load = () => {
      if (document.visibilityState === "visible") void openChat(chatId).catch(() => undefined);
    };
    load();
    document.addEventListener("visibilitychange", load);
    window.addEventListener("online", load);
    return () => {
      document.removeEventListener("visibilitychange", load);
      window.removeEventListener("online", load);
    };
  }, [chatId, userId]);

  // Online now, or when they were last here: asked again every half minute.
  useEffect(() => {
    const tick = () => {
      setNow(Date.now());
      if (document.visibilityState === "visible") void refreshPresence(chatId);
    };
    tick();
    const timer = setInterval(tick, PRESENCE_EVERY_MS);
    return () => clearInterval(timer);
  }, [chatId, userId]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [count, typing]);

  // Their messages count as read while this chat is open and in front.
  useEffect(() => {
    if (!newestTheirs) return;
    const seen = () => {
      if (document.visibilityState === "visible") markRead(chatId);
    };
    seen();
    document.addEventListener("visibilitychange", seen);
    return () => document.removeEventListener("visibilitychange", seen);
  }, [chatId, newestTheirs]);

  if (!authReady || (userId && !chatsLoaded)) return <Screen>{null}</Screen>;

  if (!chat || !artist) {
    return (
      <Screen className="items-center justify-center gap-6 px-7 text-center">
        <p className="font-display text-lg font-bold">{t.chatMissing}</p>
        <Link to="/chats" className={primaryButton}>
          {t.chats}
        </Link>
      </Screen>
    );
  }

  const alias = fanName(chat, t);
  const name = artistName(artist, lang);

  function submit(e: FormEvent) {
    e.preventDefault();
    const text = draft.trim();
    if (!text || sending) return;
    setSending(true);
    setDraft("");
    const target = editing;
    setEditing(null);
    (target ? editMessage(target.id, text) : sendMessage(chatId, text))
      .catch(() => {
        // Give the words back so nothing typed is lost.
        setDraft((current) => current || text);
        setEditing((current) => current ?? target);
        toast(target ? t.actionError : t.sendError);
      })
      .finally(() => setSending(false));
  }

  function act(action: MessageAction, message: Message) {
    setHeld(null);
    if (action === "edit") {
      setEditing(message);
      setDraft(message.text);
      return;
    }
    if (editing?.id === message.id) stopEditing();
    deleteMessage(chatId, message.id, action === "deleteForAll").then(
      () => toast(t.deleteDone),
      () => toast(t.actionError),
    );
  }

  function stopEditing() {
    setEditing(null);
    setDraft("");
  }

  return (
    <Screen className="h-dvh bg-card">
      <ChatHeader
        alias={alias}
        fanNo={chat.alias}
        typing={typing}
        seenAt={chat.peerSeenAt}
        now={now}
        reported={chat.reported}
        shared={t.bothLove(name)}
        findTo={favorite ? "/waiting" : "/pick"}
        onRename={() => setNaming(true)}
        onReport={() => {
          reportChat(chatId).then(
            () => toast(t.reportDone),
            () => toast(t.actionError),
          );
        }}
        onBlock={() => {
          blockChat(chatId).then(
            () => {
              toast(t.blockDone);
              void navigate({ to: "/chats", replace: true });
            },
            () => toast(t.actionError),
          );
        }}
      />

      {account === "guest" ? (
        <SaveNote className="mx-3 mb-2 mt-5" title={t.saveFriend} text={t.guestNote} />
      ) : null}

      <main className="flex-1 overflow-y-auto overscroll-contain bg-chat px-3 pb-4 pt-7">
        <MessageList messages={chat.messages} peerReadAt={chat.peerReadAt} typing={typing} onHold={setHeld} />
        <div ref={endRef} />
      </main>

      {naming ? (
        <NicknameSheet chatId={chatId} current={chat.nickname} open onClose={() => setNaming(false)} />
      ) : null}

      <MessageActions message={held} onPick={act} onClose={() => setHeld(null)} />

      {editing ? (
        <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 border-t border-border/70 bg-card px-4 py-2">
          <Pencil aria-hidden="true" className="size-4 text-primary" strokeWidth={1.75} />
          <p className="min-w-0 text-xs leading-relaxed">
            <span className="block font-bold text-primary">{t.editing}</span>
            <span className="block truncate text-muted-foreground">{editing.text}</span>
          </p>
          <button
            type="button"
            aria-label={t.cancelEdit}
            onClick={stopEditing}
            className="inline-flex size-8 items-center justify-center rounded-full bg-secondary text-muted-foreground transition active:bg-accent"
          >
            <X className="size-4" strokeWidth={1.75} />
          </button>
        </div>
      ) : null}

      <form onSubmit={submit} className="flex items-center gap-2 border-t border-border/70 bg-card px-3 pt-2.5 pb-safe">
        <input
          value={draft}
          onChange={(e) => {
            setDraft(e.target.value);
            if (!editing && e.target.value.trim()) notifyTyping(chatId);
          }}
          aria-label={t.yourMessage}
          placeholder={t.writeMessage}
          autoComplete="off"
          enterKeyHint="send"
          className="h-11 min-w-0 flex-1 rounded-full border border-transparent bg-secondary px-4.5 font-chat text-base outline-hidden transition placeholder:text-muted-foreground focus-visible:border-ring focus-visible:bg-card"
        />
        <button
          type="submit"
          aria-label={editing ? t.saveEdit : t.send}
          disabled={!draft.trim() || sending}
          className="bg-bubble inline-flex size-11 shrink-0 items-center justify-center rounded-full text-primary-foreground shadow-glow transition active:scale-95 disabled:bg-none disabled:bg-secondary disabled:text-muted-foreground disabled:shadow-none"
        >
          {editing ? (
            <Check className="size-5" strokeWidth={2} />
          ) : (
            <ArrowUp className="size-5" strokeWidth={2.25} />
          )}
        </button>
      </form>
    </Screen>
  );
}
