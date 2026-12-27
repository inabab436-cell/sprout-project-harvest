-- Fanly artist suggestions: fans suggest an artist, the owner's panel lists them.
-- Like the other files, nothing here can be called from a browser: only the app's
-- server (service_role) may call these functions.
-- Run the whole file once in Supabase: SQL Editor -> New query -> paste -> Run.
-- Safe to run again.

begin;

create table if not exists public.artist_suggestions (
  id uuid primary key default gen_random_uuid(),
  -- Kept without its fan when a guest or an account is removed.
  user_id uuid references auth.users (id) on delete set null,
  name text not null check (char_length(name) between 2 and 40),
  created_at timestamptz not null default now(),
  handled_at timestamptz
);
create unique index if not exists artist_suggestions_fan_name_idx
  on public.artist_suggestions (user_id, lower(name));
alter table public.artist_suggestions enable row level security;
revoke all on public.artist_suggestions from public, anon, authenticated;

-- Saves a fan's suggestion. The same name from the same fan counts once.
-- False when the fan already sent 10 in the last day.
create or replace function public.fanly_suggest_artist(p_uid uuid, p_name text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (
    select count(*) from public.artist_suggestions s
    where s.user_id = p_uid and s.created_at > now() - interval '1 day'
  ) >= 10 then
    return false;
  end if;
  insert into public.artist_suggestions (user_id, name) values (p_uid, p_name)
  on conflict (user_id, lower(name)) do nothing;
  return true;
end;
$$;

-- One line per suggested name with how many fans asked for it: new ones first.
create or replace function public.fanly_admin_suggestions()
returns table (name text, fans bigint, last_at timestamptz, handled boolean)
language sql
stable
security definer
set search_path = ''
as $$
  select min(s.name), count(*), max(s.created_at), bool_and(s.handled_at is not null)
  from public.artist_suggestions s
  group by lower(s.name)
  order by 4, 2 desc, 3 desc
  limit 300;
$$;

create or replace function public.fanly_admin_handle_suggestion(p_name text, p_handled boolean)
returns void
language sql
security definer
set search_path = ''
as $$
  update public.artist_suggestions s
  set handled_at = case when p_handled then now() else null end
  where lower(s.name) = lower(p_name);
$$;

revoke all on function
  public.fanly_suggest_artist(uuid, text), public.fanly_admin_suggestions(),
  public.fanly_admin_handle_suggestion(text, boolean)
  from public, anon, authenticated;
grant execute on function
  public.fanly_suggest_artist(uuid, text), public.fanly_admin_suggestions(),
  public.fanly_admin_handle_suggestion(text, boolean)
  to service_role;

commit;

-- Lets the app see the new functions right away.
notify pgrst, 'reload schema';
