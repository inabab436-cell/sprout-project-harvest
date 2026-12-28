// Tells the server this visitor has the app in front, for the owner's visitor log.
import { z } from "zod";
import { visitFn } from "./fanly-visits.functions";

const KEY = "fanly:visitor";
const TOUCH_EVERY_MS = 30_000;
let memoryId: string | null = null;

function visitorId(): string {
  if (memoryId) return memoryId;
  let id: string = crypto.randomUUID();
  try {
    const saved = z.uuid().safeParse(localStorage.getItem(KEY));
    if (saved.success) id = saved.data;
    else localStorage.setItem(KEY, id);
  } catch {
    // Storage unavailable: the number lasts for this visit only.
  }
  memoryId = id;
  return id;
}

function touch() {
  // The owner looking at the panel is not a visitor.
  if (window.location.pathname.startsWith("/admin")) return;
  const timeZone = new Intl.DateTimeFormat().resolvedOptions().timeZone || null;
  visitFn({ data: { visitorId: visitorId(), timeZone } }).catch(() => undefined);
}

/** Starts the count; returns what stops it. */
export function trackVisit(): () => void {
  if (document.visibilityState === "visible") touch();
  const timer = setInterval(() => {
    if (document.visibilityState === "visible") touch();
  }, TOUCH_EVERY_MS);
  // Leaving and coming back both mark the moment, so the length stays right.
  document.addEventListener("visibilitychange", touch);
  return () => {
    clearInterval(timer);
    document.removeEventListener("visibilitychange", touch);
  };
}
