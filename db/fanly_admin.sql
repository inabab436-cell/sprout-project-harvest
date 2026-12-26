-- Fanly admin panel: what the owner's panel needs from the database.
-- Run AFTER fanly_chat.sql. Like the chat file, nothing here can be called from
-- a browser: only the app's server (service_role) may call these functions, and
-- it does so only after the owner has signed in to the panel.
-- Run the whole file once in Supabase: SQL Editor -> New query -> paste -> Run.
-- Safe to run again.

begin;

-- ---------------------------------------------------------------- sign-in attempts

-- Counts wrong passwords typed into the panel, so the password cannot be guessed
-- by trying again and again.
create table if not exists public.sign_in_attempts (
  key text primary key,
  attempts int not null,
  window_start timestamptz not null default now()
);
alter table public.sign_in_attempts enable row level security;
revoke all on public.sign_in_attempts from public, anon, authenticated;

create or replace function public.take_sign_in_attempt(_key text, _limit int, _window interval)
returns boolean
language sql
security definer
set search_path = ''
as $$
  insert into public.sign_in_attempts as a (key, attempts) values (_key, 1)
  on conflict (key) do update set
    attempts = case when a.window_start < now() - _window then 1 else a.attempts + 1 end,
    window_start = case when a.window_start < now() - _window then now() else a.window_start end
  returning a.attempts <= _limit;
$$;

create or replace function public.clear_sign_in_attempts(_keys text[])
returns void
language sql
security definer
set search_path = ''
as $$
  delete from public.sign_in_attempts a where a.key = any (_keys);
$$;

-- ---------------------------------------------------------------- who is online

-- The app tells the server "I am still here" about once a minute.
create table if not exists public.fan_presence (
  user_id uuid primary key references auth.users (id) on delete cascade,
  seen_at timestamptz not null default now()
);
alter table public.fan_presence enable row level security;
revoke all on public.fan_presence from public, anon, authenticated;

create or replace function public.fanly_touch_presence(p_uid uuid)
returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.fan_presence as p (user_id) values (p_uid)
  on conflict (user_id) do update set seen_at = now();
$$;

-- When the other fan of a chat was last in the app, for "online now" / "last seen".
-- fanly_peer refuses anyone who is not a member of the chat.
create or replace function public.fanly_peer_seen(p_uid uuid, p_chat_id uuid)
returns timestamptz
language sql
stable
security definer
set search_path = ''
as $$
  select p.seen_at from public.fan_presence p
  where p.user_id = public.fanly_peer(p_uid, p_chat_id);
$$;

-- ---------------------------------------------------------------- reports

alter table public.reports add column if not exists handled_at timestamptz;

-- ---------------------------------------------------------------- panel reads

-- Counts for the first page: who is online, totals, and fans and chats per artist.
create or replace function public.fanly_admin_overview()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'online', (
      select count(*) from public.fan_presence p
      where p.seen_at > now() - interval '2 minutes'
    ),
    'online_registered', (
      select count(*) from public.fan_presence p
      join auth.users u on u.id = p.user_id
      where p.seen_at > now() - interval '2 minutes' and coalesce(u.is_anonymous, false) = false
    ),
    'registered', (select count(*) from auth.users u where coalesce(u.is_anonymous, false) = false),
    'chats', (select count(*) from public.chats c),
    'messages', (select count(*) from public.messages m),
    'open_reports', (select count(*) from public.reports r where r.handled_at is null),
    'artists', coalesce((
      select jsonb_agg(
        jsonb_build_object('artist_id', a.artist_id, 'chats', a.chats, 'fans', a.fans)
        order by a.chats desc, a.artist_id
      )
      from (
        select c.artist_id, count(distinct c.id) as chats, count(distinct m.user_id) as fans
        from public.chats c
        left join public.chat_members m on m.chat_id = c.id
        group by c.artist_id
      ) a
    ), '[]'::jsonb)
  );
$$;

-- Every chat, newest activity first, with its two fans.
create or replace function public.fanly_admin_chats()
returns table (
  chat_id uuid,
  artist_id text,
  created_at timestamptz,
  last_at timestamptz,
  message_count bigint,
  last_body text,
  members jsonb
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    c.id,
    c.artist_id,
    c.created_at,
    c.last_message_at,
    (select count(*) from public.messages m where m.chat_id = c.id),
    (
      select m.body from public.messages m
      where m.chat_id = c.id
      order by m.created_at desc
      limit 1
    ),
    coalesce((
      select jsonb_agg(
        jsonb_build_object(
          'user_id', cm.user_id,
          'alias_no', cm.alias_no,
          'email', u.email,
          'guest', coalesce(u.is_anonymous, false),
          'banned_until', u.banned_until
        )
        order by cm.alias_no
      )
      from public.chat_members cm
      join auth.users u on u.id = cm.user_id
      where cm.chat_id = c.id
    ), '[]'::jsonb)
  from public.chats c
  order by coalesce(c.last_message_at, c.created_at) desc
  limit 300;
$$;

-- One chat's messages, oldest first (latest 500).
create or replace function public.fanly_admin_messages(p_chat_id uuid)
returns setof public.messages
language sql
stable
security definer
set search_path = ''
as $$
  select x.* from (
    select m.* from public.messages m
    where m.chat_id = p_chat_id
    order by m.created_at desc
    limit 500
  ) x
  order by x.created_at;
$$;

-- Reports, newest first, with who was reported and how often.
create or replace function public.fanly_admin_reports()
returns table (
  id uuid,
  chat_id uuid,
  artist_id text,
  created_at timestamptz,
  handled_at timestamptz,
  reporter_alias integer,
  reported_id uuid,
  reported_alias integer,
  reported_email text,
  reported_guest boolean,
  reported_banned_until timestamptz,
  reports_against bigint
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    r.id,
    r.chat_id,
    c.artist_id,
    r.created_at,
    r.handled_at,
    (select cm.alias_no from public.chat_members cm where cm.chat_id = r.chat_id and cm.user_id = r.reporter_id),
    r.reported_id,
    (select cm.alias_no from public.chat_members cm where cm.chat_id = r.chat_id and cm.user_id = r.reported_id),
    u.email,
    coalesce(u.is_anonymous, false),
    u.banned_until,
    (select count(*) from public.reports x where x.reported_id = r.reported_id)
  from public.reports r
  join public.chats c on c.id = r.chat_id
  join auth.users u on u.id = r.reported_id
  order by r.handled_at is not null, r.created_at desc
  limit 300;
$$;

create or replace function public.fanly_admin_handle_report(p_id uuid, p_handled boolean)
returns void
language sql
security definer
set search_path = ''
as $$
  update public.reports r
  set handled_at = case when p_handled then now() else null end
  where r.id = p_id;
$$;

-- Registered accounts only (guests have no account), newest first.
create or replace function public.fanly_admin_accounts()
returns table (
  user_id uuid,
  email text,
  created_at timestamptz,
  last_sign_in_at timestamptz,
  banned_until timestamptz,
  chats bigint,
  online boolean
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    u.id,
    u.email::text,
    u.created_at,
    u.last_sign_in_at,
    u.banned_until,
    (select count(*) from public.chat_members cm where cm.user_id = u.id),
    exists (
      select 1 from public.fan_presence p
      where p.user_id = u.id and p.seen_at > now() - interval '2 minutes'
    )
  from auth.users u
  where coalesce(u.is_anonymous, false) = false
  order by u.created_at desc
  limit 500;
$$;

-- ---------------------------------------------------------------- access

revoke all on function
  public.take_sign_in_attempt(text, int, interval), public.clear_sign_in_attempts(text[]),
  public.fanly_touch_presence(uuid), public.fanly_peer_seen(uuid, uuid), public.fanly_admin_overview(),
  public.fanly_admin_chats(), public.fanly_admin_messages(uuid),
  public.fanly_admin_reports(), public.fanly_admin_handle_report(uuid, boolean),
  public.fanly_admin_accounts()
  from public, anon, authenticated;
grant execute on function
  public.take_sign_in_attempt(text, int, interval), public.clear_sign_in_attempts(text[]),
  public.fanly_touch_presence(uuid), public.fanly_peer_seen(uuid, uuid), public.fanly_admin_overview(),
  public.fanly_admin_chats(), public.fanly_admin_messages(uuid),
  public.fanly_admin_reports(), public.fanly_admin_handle_report(uuid, boolean),
  public.fanly_admin_accounts()
  to service_role;

commit;
