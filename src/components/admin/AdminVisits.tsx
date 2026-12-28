import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import type { Visit } from "@/lib/fanly-admin-rows";
import { panelVisitsFn } from "@/lib/fanly-admin.functions";
import { useT, type Strings } from "@/lib/i18n";
import { stayParts } from "@/lib/visit";
import { Note, panelCard, useDateFormat } from "./parts";

function stayText(total: number, t: Strings): string {
  const { hours, minutes, seconds } = stayParts(total);
  const parts = [
    hours > 0 ? t.admin.hours(hours) : null,
    minutes > 0 ? t.admin.minutes(minutes) : null,
    seconds > 0 ? t.admin.seconds(seconds) : null,
  ].filter((part) => part !== null);
  return parts.length > 0 ? parts.join(" ") : t.admin.seconds(0);
}

/** Who opened the app: how many, from where, when, and for how long. */
export function AdminVisits() {
  const { lang, t } = useT();
  const date = useDateFormat();
  const load = useServerFn(panelVisitsFn);
  const query = useQuery({ queryKey: ["panel", "visits"], queryFn: () => load(), refetchInterval: 30_000 });

  if (query.isError) return <Note>{t.admin.visitsFailed}</Note>;
  const data = query.data;
  if (!data) return null;

  const regions = new Intl.DisplayNames([lang], { type: "region" });
  const country = (code: string) => regions.of(code) ?? code;
  const place = (visit: Visit) => {
    const known = [visit.country ? country(visit.country) : null, visit.city].filter((part) => part !== null);
    if (known.length > 0) return known.join(" · ");
    const zone = visit.time_zone?.split("/").at(-1)?.replaceAll("_", " ");
    return zone ? t.admin.timeZone(zone) : t.admin.placeUnknown;
  };
  const totals = [
    { label: t.admin.visitorsDay, value: data.visitors_day },
    { label: t.admin.visitorsAll, value: data.visitors },
    { label: t.admin.visitsAll, value: data.visits },
    { label: t.admin.averageStay, value: stayText(data.average_seconds, t) },
  ];

  return (
    <div className="flex flex-col gap-3">
      <section className="rounded-3xl bg-primary p-5 text-primary-foreground">
        <p className="flex items-center gap-2 text-sm">
          <span className="animate-dot size-2 rounded-full bg-primary-foreground" />
          {t.admin.hereNow}
        </p>
        <p className="mt-1 font-display text-5xl font-extrabold tabular-nums">{data.here_now}</p>
      </section>

      <dl className="grid grid-cols-2 gap-3">
        {totals.map((item) => (
          <div key={item.label} className={panelCard}>
            <dt className="text-xs text-muted-foreground">{item.label}</dt>
            <dd className="mt-1 font-display text-2xl font-bold tabular-nums">{item.value}</dd>
          </div>
        ))}
      </dl>

      {data.countries.length > 0 ? (
        <section className={panelCard}>
          <h2 className="font-display text-base font-bold">{t.admin.countries}</h2>
          <ul className="mt-3 flex flex-col gap-2.5">
            {data.countries.map((row) => (
              <li key={row.country} className="flex items-baseline justify-between gap-3 text-sm">
                <span className="min-w-0 truncate">{country(row.country)}</span>
                <span className="shrink-0 font-bold tabular-nums">{row.visitors}</span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section className={panelCard}>
        <h2 className="font-display text-base font-bold">{t.admin.visitLog}</h2>
        {data.recent.length === 0 ? (
          <p className="mt-3 text-sm text-muted-foreground">{t.admin.empty}</p>
        ) : (
          <ul className="mt-1 divide-y">
            {data.recent.map((visit) => (
              <li key={visit.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 py-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium">{place(visit)}</p>
                  <p className="mt-0.5 text-xs tabular-nums text-muted-foreground">
                    {t.admin.enteredAt(date(visit.started_at))}
                  </p>
                </div>
                <div className="text-end text-xs">
                  <p className="font-medium tabular-nums">{t.admin.stayed(stayText(visit.seconds, t))}</p>
                  {visit.here ? (
                    <p className="mt-0.5 inline-flex items-center gap-1 font-medium text-mint">
                      <span className="size-1.5 rounded-full bg-mint" />
                      {t.admin.online}
                    </p>
                  ) : null}
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
