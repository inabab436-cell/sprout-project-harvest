import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { getArtist } from "@/lib/artists";
import type { Person } from "@/lib/fanly-admin-rows";
import { panelHandleReportFn, panelReportsFn } from "@/lib/fanly-admin.functions";
import { artistName, useT } from "@/lib/i18n";
import { cn } from "@/lib/utils";
import { PersonSheet } from "./PersonSheet";
import { Note, StateBadge, panelCard, smallButton, useDateFormat } from "./parts";

export function AdminReports() {
  const { lang, t } = useT();
  const date = useDateFormat();
  const queryClient = useQueryClient();
  const load = useServerFn(panelReportsFn);
  const handle = useServerFn(panelHandleReportFn);
  const [person, setPerson] = useState<Person | null>(null);
  const query = useQuery({ queryKey: ["panel", "reports"], queryFn: () => load(), refetchInterval: 30_000 });
  const review = useMutation({
    mutationFn: (input: { reportId: string; handled: boolean }) => handle({ data: input }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["panel"] }),
    onError: () => {
      toast(t.admin.failed);
    },
  });

  if (query.isError) return <Note>{t.admin.loadFailed}</Note>;
  const reports = query.data;
  if (!reports) return null;
  if (reports.length === 0) return <Note>{t.admin.empty}</Note>;

  return (
    <>
      <ul className="flex flex-col gap-2.5">
        {reports.map((report) => {
          const artist = getArtist(report.artist_id);
          const handled = report.handled_at !== null;
          const label = t.admin.fanNo(report.reported_alias);
          return (
            <li key={report.id} className={cn(panelCard, handled && "opacity-60")}>
              <div className="flex items-baseline justify-between gap-3">
                <p className="text-sm font-bold">{label}</p>
                <span dir="ltr" className="shrink-0 text-xs tabular-nums text-muted-foreground">
                  {date(report.created_at)}
                </span>
              </div>
              <p
                dir={report.reported_email ? "ltr" : undefined}
                className="truncate text-start text-xs text-muted-foreground"
              >
                {report.reported_email ?? t.admin.guest}
              </p>
              <p className="mt-2 flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                <span className="rounded-full bg-tint px-2.5 py-0.5 font-medium text-secondary-foreground">
                  {artist ? artistName(artist, lang) : report.artist_id}
                </span>
                {t.admin.reportedBy(t.admin.fanNo(report.reporter_alias))} · {t.admin.timesReported(report.reports_against)}
              </p>
              <StateBadge bannedUntil={report.reported_banned_until} className="mt-2" />
              <div className="mt-3 flex flex-wrap gap-2">
                <Link to="/admin" search={{ tab: "chats", chat: report.chat_id }} className={smallButton}>
                  {t.admin.openChat}
                </Link>
                <button
                  type="button"
                  className={smallButton}
                  onClick={() =>
                    setPerson({
                      userId: report.reported_id,
                      label,
                      email: report.reported_email,
                      guest: report.reported_guest,
                      bannedUntil: report.reported_banned_until,
                    })
                  }
                >
                  {t.admin.manage}
                </button>
                <button
                  type="button"
                  disabled={review.isPending}
                  className={smallButton}
                  onClick={() => review.mutate({ reportId: report.id, handled: !handled })}
                >
                  {handled ? t.admin.reopen : t.admin.markHandled}
                </button>
              </div>
            </li>
          );
        })}
      </ul>
      <PersonSheet person={person} onClose={() => setPerson(null)} />
    </>
  );
}
