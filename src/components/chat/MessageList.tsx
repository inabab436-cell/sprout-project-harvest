import { useRef, type KeyboardEvent, type PointerEvent } from "react";
import { Ban, Check, CheckCheck } from "lucide-react";
import type { Message } from "@/lib/fanly-store";
import { useT } from "@/lib/i18n";
import { receiptOf } from "@/lib/message-rules";
import { cn } from "@/lib/utils";

/** How long a finger must rest on a message to open its options. */
const HOLD_MS = 450;
/** A finger that travels further than this is scrolling, not holding. */
const MOVE_PX = 10;

function Bubble({
  message,
  time,
  peerReadAt,
  startsGroup,
  endsGroup,
  onHold,
}: {
  message: Message;
  /** First / last of a run of messages from the same side. */
  startsGroup: boolean;
  endsGroup: boolean;
  time: string;
  peerReadAt: number | null;
  onHold: (message: Message) => void;
}) {
  const { t } = useT();
  const hold = useRef<{ timer: ReturnType<typeof setTimeout>; x: number; y: number } | null>(null);
  const mine = message.from === "me";
  const read = mine && receiptOf(message.at, peerReadAt) === "read";

  function stop() {
    if (hold.current) clearTimeout(hold.current.timer);
    hold.current = null;
  }
  function start(e: PointerEvent) {
    stop();
    hold.current = {
      x: e.clientX,
      y: e.clientY,
      timer: setTimeout(() => {
        hold.current = null;
        onHold(message);
      }, HOLD_MS),
    };
  }
  function move(e: PointerEvent) {
    const h = hold.current;
    if (h && Math.hypot(e.clientX - h.x, e.clientY - h.y) > MOVE_PX) stop();
  }
  function key(e: KeyboardEvent) {
    if (e.key !== "Enter" && e.key !== " ") return;
    e.preventDefault();
    onHold(message);
  }

  return (
    <li className={cn("flex", startsGroup ? "mt-3 first:mt-0" : "mt-0.5", mine ? "rtl:justify-start ltr:justify-end" : "rtl:justify-end ltr:justify-start")}>
      <div
        role="button"
        tabIndex={0}
        aria-haspopup="dialog"
        aria-label={t.messageOptions}
        onPointerDown={start}
        onPointerMove={move}
        onPointerUp={stop}
        onPointerCancel={stop}
        onPointerLeave={stop}
        onKeyDown={key}
        onContextMenu={(e) => {
          e.preventDefault();
          stop();
          onHold(message);
        }}
        className={cn(
          "max-w-[80%] touch-pan-y select-none rounded-[1.25rem] px-3.5 pb-1.5 pt-2 outline-hidden transition active:scale-[0.98] focus-visible:ring-2 focus-visible:ring-ring",
          mine ? "bg-bubble text-primary-foreground" : "bg-card text-card-foreground shadow-xs",
          endsGroup && (mine ? "rounded-br-[0.375rem]" : "rounded-bl-[0.375rem]"),
        )}
      >
        {message.deleted ? (
          <p className="flex items-center gap-1.5 font-chat text-sm italic leading-[1.6] opacity-75">
            <Ban aria-hidden="true" className="size-3.5 shrink-0" strokeWidth={1.75} />
            {t.deletedMessage}
          </p>
        ) : (
          <p className="whitespace-pre-wrap break-words font-chat text-[0.9375rem] leading-[1.6]">{message.text}</p>
        )}
        <p className="mt-1 flex items-center justify-end gap-1 font-chat text-[0.6875rem] leading-none opacity-75">
          {message.edited && !message.deleted ? <span>{t.edited}</span> : null}
          <span dir="ltr" className="tabular-nums">
            {time}
          </span>
          {mine && !message.deleted ? (
            read ? (
              <CheckCheck role="img" aria-label={t.read} className="size-3.5" strokeWidth={2} />
            ) : (
              <Check role="img" aria-label={t.sent} className="size-3.5" strokeWidth={2} />
            )
          ) : null}
        </p>
      </div>
    </li>
  );
}

/** The messages of one chat, the ticks under mine, and "typing…" while the other fan writes. */
export function MessageList({
  messages,
  peerReadAt,
  typing,
  onHold,
}: {
  messages: Message[];
  peerReadAt: number | null;
  typing: boolean;
  onHold: (message: Message) => void;
}) {
  const { t } = useT();
  const timeFormat = new Intl.DateTimeFormat(t.timeLocale, { hour: "numeric", minute: "2-digit" });
  return (
    <ol className="flex flex-col">
      {messages.map((m, i) => (
        <Bubble
          key={m.id}
          message={m}
          time={timeFormat.format(m.at)}
          peerReadAt={peerReadAt}
          startsGroup={messages[i - 1]?.from !== m.from}
          endsGroup={messages[i + 1]?.from !== m.from}
          onHold={onHold}
        />
      ))}
      {typing ? (
        <li className="mt-3 flex rtl:justify-end ltr:justify-start">
          <p
            role="status"
            aria-label={t.typing}
            className="flex h-10 items-center gap-1 rounded-[1.25rem] rounded-bl-[0.375rem] bg-card px-4 shadow-xs"
          >
            <span className="animate-dot size-1.5 rounded-full bg-muted-foreground" />
            <span className="animate-dot size-1.5 rounded-full bg-muted-foreground [animation-delay:0.2s]" />
            <span className="animate-dot size-1.5 rounded-full bg-muted-foreground [animation-delay:0.4s]" />
          </p>
        </li>
      ) : null}
    </ol>
  );
}
