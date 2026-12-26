import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Monogram } from "@/components/Monogram";
import { getArtist } from "@/lib/artists";
import { panelOverviewFn } from "@/lib/fanly-admin.functions";
import { artistName, useT } from "@/lib/i18n";
import { Note, panelCard } from "./parts";

export function AdminOverview() {
  const { lang, t } = useT();
  const load = useServerFn(panelOverviewFn);
  const query = useQuery({ queryKey: ["panel", "overview"], queryFn: () => load(), refetchInterval: 30_000 });

  if (query.isError) return <Note>{t.admin.loadFailed}</Note>;
  const data = query.data;
  if (!data) return null;
  const most = Math.max(1, ...data.artists.map((a) => a.chats));
  const totals = [
    { label: t.admin.registered, value: data.registered },
    { label: t.admin.openReports, value: data.open_reports },
    { label: t.admin.allChats, value: data.chats },
    { label: t.admin.allMessages, value: data.messages },
  ];

  return (
    <div className="flex flex-col gap-3">
      <section className="rounded-3xl bg-primary p-5 text-primary-foreground">
        <p className="flex items-center gap-2 text-sm">
          <span className="animate-dot size-2 rounded-full bg-primary-foreground" />
          {t.admin.onlineNow}
        </p>
        <p className="mt-1 font-display text-5xl font-extrabold tabular-nums">{data.online}</p>
        <p className="mt-1 text-xs text-primary-foreground/80">{t.admin.onlineRegistered(data.online_registered)}</p>
      </section>

      <dl className="grid grid-cols-2 gap-3">
        {totals.map((item) => (
          <div key={item.label} className={panelCard}>
            <dt className="text-xs text-muted-foreground">{item.label}</dt>
            <dd className="mt-1 font-display text-2xl font-bold tabular-nums">{item.value}</dd>
          </div>
        ))}
      </dl>

      <section className={panelCard}>
        <h2 className="font-display text-base font-bold">{t.admin.perArtist}</h2>
        {data.artists.length === 0 ? (
          <p className="mt-3 text-sm text-muted-foreground">{t.admin.empty}</p>
        ) : (
          <ul className="mt-4 flex flex-col gap-4">
            {data.artists.map((row) => {
              const artist = getArtist(row.artist_id);
              return (
                <li key={row.artist_id} className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-3">
                  {artist ? <Monogram artist={artist} className="size-10 text-sm" /> : <span className="size-10" />}
                  <div className="min-w-0">
                    <p className="flex items-baseline justify-between gap-2">
                      <span className="truncate text-sm font-medium">
                        {artist ? artistName(artist, lang) : row.artist_id}
                      </span>
                      <span className="shrink-0 text-xs tabular-nums text-muted-foreground">
                        {t.admin.fansCount(row.fans)} · {t.admin.chatsCount(row.chats)}
                      </span>
                    </p>
                    <span className="mt-2 block h-1.5 overflow-hidden rounded-full bg-secondary">
                      <span
                        className="block h-full rounded-full bg-primary"
                        style={{ width: `${Math.round((row.chats / most) * 100)}%` }}
                      />
                    </span>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
