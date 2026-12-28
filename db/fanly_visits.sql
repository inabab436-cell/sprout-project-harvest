-- Fanly visits: how many people opened the app, from where, when, and for how long.
-- Like the other files, nothing here can be called from a browser: only the app's
-- server (service_role) may call these functions. No IP address is ever stored.
-- Run the whole file once in Supabase: SQL Editor -> New query -> paste -> Run.
-- Safe to run again.

begin;

create table if not exists public.app_visits (
  id uuid primary key default gen_random_uuid(),
  -- A random number kept on the visitor's device; it says nothing about who they are.
  visitor_id uuid not null,
  started_at timestamptz not null default now(),
  last_at timestamptz not null default now(),
  -- Time with the app in front, not time since it was opened.
  seconds numeric not null default 0,
  country text check (country ~ '^[A-Z]{2}$'),
  city text check (char_length(city) <= 80),
  time_zone text check (char_length(time_zone) <= 60)
);
create index if not exists app_visits_visitor_idx on public.app_visits (visitor_id, last_at desc);
create index if not exists app_visits_started_idx on public.app_visits (started_at desc);
alter table public.app_visits enable row level security;
revoke all on public.app_visits from public, anon, authenticated;

-- The app says "still in front" every 30 seconds. A gap of up to 45 seconds counts as
-- time spent; a longer one means the app was away. After 30 minutes away it is a new visit.
create or replace function public.fanly_touch_visit(
  p_visitor_id uuid, p_country text, p_city text, p_time_zone text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_id uuid;
begin
  -- Two tabs opening together make one visit.
  perform pg_advisory_xact_lock(hashtextextended(p_visitor_id::text, 0));
  select v.id into v_id from public.app_visits v
  where v.visitor_id = p_visitor_id and v.last_at > now() - interval '30 minutes'
  order by v.last_at desc
  limit 1;
  if v_id is null then
    insert into public.app_visits (visitor_id, country, city, time_zone)
    values (p_visitor_id, p_country, p_city, p_time_zone);
    return;
  end if;
  update public.app_visits v set
    seconds = v.seconds + case
      when now() - v.last_at <= interval '45 seconds' then extract(epoch from now() - v.last_at)
      else 0
    end,
    last_at = now(),
    country = coalesce(v.country, p_country),
    city = coalesce(v.city, p_city)
  where v.id = v_id;
end;
$$;

-- Everything the panel's visitors page shows, with the latest 200 visits.
create or replace function public.fanly_admin_visits()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'here_now', (
      select count(distinct v.visitor_id) from public.app_visits v
      where v.last_at > now() - interval '1 minute'
    ),
    'visitors_day', (
      select count(distinct v.visitor_id) from public.app_visits v
      where v.last_at > now() - interval '1 day'
    ),
    'visitors', (select count(distinct v.visitor_id) from public.app_visits v),
    'visits', (select count(*) from public.app_visits v),
    'average_seconds', (select coalesce(round(avg(v.seconds)), 0) from public.app_visits v),
    'countries', coalesce((
      select jsonb_agg(
        jsonb_build_object('country', c.country, 'visitors', c.visitors)
        order by c.visitors desc, c.country
      )
      from (
        select v.country, count(distinct v.visitor_id) as visitors
        from public.app_visits v
        where v.country is not null
        group by v.country
      ) c
    ), '[]'::jsonb),
    'recent', coalesce((
      select jsonb_agg(
        jsonb_build_object(
          'id', r.id, 'started_at', r.started_at, 'seconds', round(r.seconds),
          'here', r.last_at > now() - interval '1 minute',
          'country', r.country, 'city', r.city, 'time_zone', r.time_zone
        )
        order by r.started_at desc
      )
      from (select * from public.app_visits v order by v.started_at desc limit 200) r
    ), '[]'::jsonb)
  );
$$;

revoke all on function
  public.fanly_touch_visit(uuid, text, text, text), public.fanly_admin_visits()
  from public, anon, authenticated;
grant execute on function
  public.fanly_touch_visit(uuid, text, text, text), public.fanly_admin_visits()
  to service_role;

commit;

-- Lets the app see the new functions right away.
notify pgrst, 'reload schema';
