import type { CSSProperties } from "react";
import { UserRound } from "lucide-react";
import { fanHue } from "@/lib/fan-color";
import { cn } from "@/lib/utils";

/** Another fan's picture: a plain colour of their own (red, green, blue…), never a photo. */
export function FanAvatar({ alias, className }: { alias: string; className?: string }) {
  const style: CSSProperties & Record<"--h", number> = { "--h": fanHue(alias) };
  return (
    <span
      aria-hidden="true"
      style={style}
      className={cn("fan-avatar inline-flex shrink-0 items-center justify-center rounded-full", className)}
    >
      <UserRound className="size-[55%]" strokeWidth={2} />
    </span>
  );
}
