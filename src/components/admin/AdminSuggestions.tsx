import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { panelHandleSuggestionFn, panelSuggestionsFn } from "@/lib/fanly-admin.functions";
import { useT } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { Note, panelCard, smallButton, useDateFormat } from "./parts";

/** Artists the fans asked for: new ones first, the most wanted on top. */
export function AdminSuggestions() {
  const { t } = useT();
  const date = useDateFormat();
  const queryClient = useQueryClient();
  const load = useServerFn(panelSuggestionsFn);
  const handle = useServerFn(panelHandleSuggestionFn);
  const query = useQuery({ queryKey: ["panel", "suggestions"], queryFn: () => load(), refetchInterval: 30_000 });
  const review = useMutation({
    mutationFn: (input: { name: string; handled: boolean }) => handle({ data: input }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["panel", "suggestions"] }),
    onError: () => {
      toast(t.admin.failed);
    },
  });

  if (query.isError) return <Note>{t.admin.suggestionsFailed}</Note>;
  const suggestions = query.data;
  if (!suggestions) return null;
  if (suggestions.length === 0) return <Note>{t.admin.empty}</Note>;

  return (
    <ul className="flex flex-col gap-2.5">
      {suggestions.map((item) => (
        <li key={item.name} className={cn(panelCard, item.handled && "opacity-60")}>
          <div className="flex items-baseline justify-between gap-3">
            <p dir="auto" className="min-w-0 text-sm font-bold wrap-anywhere">
              {item.name}
            </p>
            <span dir="ltr" className="shrink-0 text-xs tabular-nums text-muted-foreground">
              {date(item.last_at)}
            </span>
          </div>
          <div className="mt-2 flex items-center justify-between gap-3">
            <p className="text-xs text-muted-foreground">{t.admin.suggestedBy(item.fans)}</p>
            <button
              type="button"
              disabled={review.isPending}
              className={smallButton}
              onClick={() => review.mutate({ name: item.name, handled: !item.handled })}
            >
              {item.handled ? t.admin.reopen : t.admin.markHandled}
            </button>
          </div>
        </li>
      ))}
    </ul>
  );
}
