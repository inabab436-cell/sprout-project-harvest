import type { MouseEvent, ReactNode } from "react";
import { Link, useCanGoBack, useNavigate, useRouter } from "@tanstack/react-router";
import { ChevronRight, Languages } from "lucide-react";
import { setLang, useT } from "@/lib/i18n";
import { cn } from "@/lib/utils";

/** Phone-width page frame shared by every screen. */
export function Screen({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn("mx-auto flex min-h-dvh w-full max-w-[430px] flex-col", className)}>
      {children}
    </div>
  );
}

/** The Fanly mark: a chat bubble holding a heart. Same drawing as public/favicon.svg. */
export function Logo({ className }: { className?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 32 32" className={cn("size-7 shrink-0", className)}>
      <rect width="32" height="32" rx="9" className="fill-primary" />
      <path
        className="fill-primary-foreground"
        d="M9 8h14a4 4 0 0 1 4 4v7a4 4 0 0 1-4 4h-7l-5 4v-4H9a4 4 0 0 1-4-4v-7a4 4 0 0 1 4-4z"
      />
      <path
        className="fill-primary"
        d="M16 19.8l-3.7-3.6a2.2 2.2 0 0 1 3.1-3.1l.6.6.6-.6a2.2 2.2 0 0 1 3.1 3.1z"
      />
    </svg>
  );
}

/** Five quick taps on the logo open the owner's panel. Kept outside the component: the logo is redrawn on every screen. */
const taps = { count: 0, at: 0 };
const TAP_GAP_MS = 1500;

export function Wordmark({ className }: { className?: string }) {
  const navigate = useNavigate();
  function countTap(event: MouseEvent) {
    const now = Date.now();
    taps.count = now - taps.at < TAP_GAP_MS ? taps.count + 1 : 1;
    taps.at = now;
    if (taps.count < 5) return;
    taps.count = 0;
    event.preventDefault();
    void navigate({ to: "/admin" });
  }
  return (
    <Link
      to="/"
      dir="ltr"
      onClick={countTap}
      className={cn(
        "inline-flex items-center gap-2 font-display text-lg font-extrabold tracking-tight text-foreground",
        className,
      )}
    >
      <Logo />
      Fanly
    </Link>
  );
}

/**
 * Back arrow for a screen's top bar: returns to the screen the fan came from, or to `to`
 * when the app was opened on this screen. `fixed` always goes to `to`.
 */
export function BackButton({ to, fixed }: { to: "/" | "/pick" | "/chats"; fixed?: boolean }) {
  const router = useRouter();
  const canGoBack = useCanGoBack();
  const { t } = useT();
  function goBack(event: MouseEvent) {
    if (fixed || !canGoBack) return;
    event.preventDefault();
    router.history.back();
  }
  return (
    <Link to={to} aria-label={t.back} onClick={goBack} className={iconButton}>
      <ChevronRight className="size-5 ltr:rotate-180" strokeWidth={1.75} />
    </Link>
  );
}

/** Switches the whole app between Arabic and English. */
export function LangToggle({ className }: { className?: string }) {
  const { lang, t } = useT();
  const next = lang === "ar" ? "en" : "ar";
  return (
    <button
      type="button"
      lang={next}
      onClick={() => setLang(next)}
      className={cn(
        "inline-flex h-10 items-center gap-1.5 rounded-xl bg-secondary px-3 text-xs font-medium text-secondary-foreground transition active:bg-accent",
        className,
      )}
    >
      <Languages aria-hidden="true" className="size-4" strokeWidth={1.75} />
      {t.switchTo}
    </button>
  );
}

/** Main action: one solid button per screen. */
export const primaryButton =
  "inline-flex h-13 w-full items-center justify-center gap-2 rounded-2xl bg-primary px-6 text-base font-bold text-primary-foreground transition active:scale-[0.98] active:bg-primary/90 disabled:bg-secondary disabled:font-medium disabled:text-muted-foreground disabled:active:scale-100";

/** Secondary action: a plain outlined button. */
export const quietButton =
  "inline-flex h-12 items-center justify-center gap-2 rounded-2xl border bg-card px-6 text-sm font-medium text-foreground transition active:scale-[0.98] active:bg-secondary disabled:opacity-50";

/** Small tool: a soft square holding one icon. Icons inside are size-5, stroke 1.75. */
export const iconButton =
  "inline-flex size-10 shrink-0 items-center justify-center rounded-xl bg-secondary text-secondary-foreground transition active:bg-accent";
