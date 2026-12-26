-- Fanly real chat: tables, access rules, matching, messages, block and report.
-- The browser never touches these tables or functions. Every request goes to the
-- app's server, which checks who is signed in and then calls the functions below
-- with that fan's id. Only the server's key (service_role) may call them.
-- Run the whole file once in Supabase: SQL Editor -> New query -> paste -> Run.
-- Safe to run again: it only creates what is missing and replaces the functions.

begin;

-- ---------------------------------------------------------------- tables

create table if not exists public.chats (
  id uuid primary key default gen_random_uuid(),
  artist_id text not null check (artist_id ~ '^[a-z]{2,24}$'),
  created_at timestamptz not null default now(),
  last_message_at timestamptz
);

create table if not exists public.chat_members (
  chat_id uuid not null references public.chats (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  -- The number shown to the other fan ("Fan 482"); no real name is ever stored.
  alias_no integer not null check (alias_no between 100 and 999),
  joined_at timestamptz not null default now(),
  primary key (chat_id, user_id)
);
create index if not exists chat_members_user_idx on public.chat_members (user_id);

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  chat_id uuid not null references public.chats (id) on delete cascade,
  sender_id uuid not null references auth.users (id) on delete cascade,
  body text not null check (char_length(body) between 1 and 2000),
  created_at timestamptz not null default now()
);
create index if not exists messages_chat_created_idx on public.messages (chat_id, created_at);
-- Edited and "deleted for everyone" messages keep their row: the fans see the
-- change, the owner's panel still sees the original words.
alter table public.messages add column if not exists edited_at timestamptz;
alter table public.messages add column if not exists deleted_at timestamptz;

-- When each fan last opened the chat: the other fan's ticks turn double.
alter table public.chat_members add column if not exists read_at timestamptz;
-- The nickname this member gave the other fan of the chat; only this member sees it.
alter table public.chat_members add column if not exists peer_nickname text
  check (char_length(peer_nickname) between 1 and 20);

-- "Delete for me": the message disappears for that one fan only.
create table if not exists public.message_hides (
  message_id uuid not null references public.messages (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (message_id, user_id)
);
create index if not exists message_hides_user_idx on public.message_hides (user_id);

create table if not exists public.blocks (
  blocker_id uuid not null references auth.users (id) on delete cascade,
  blocked_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id),
  check (blocker_id <> blocked_id)
);
create index if not exists blocks_blocked_idx on public.blocks (blocked_id);

create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  chat_id uuid not null references public.chats (id) on delete cascade,
  reporter_id uuid not null references auth.users (id) on delete cascade,
  reported_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (chat_id, reporter_id)
);

-- Fans currently waiting for a match.
create table if not exists public.match_queue (
  user_id uuid primary key references auth.users (id) on delete cascade,
  artist_ids text[] not null,
  matched_chat_id uuid references public.chats (id) on delete set null,
  created_at timestamptz not null default now(),
  seen_at timestamptz not null default now()
);

-- ---------------------------------------------------------------- access

alter table public.chats enable row level security;
alter table public.chat_members enable row level security;
alter table public.messages enable row level security;
alter table public.blocks enable row level security;
alter table public.reports enable row level security;
alter table public.match_queue enable row level security;
alter table public.message_hides enable row level security;

-- Nobody signed in from a browser reads or writes the tables. There are no
-- policies, so row level security denies everything to them as well.
revoke all on public.chats, public.chat_members, public.messages,
  public.blocks, public.reports, public.match_queue, public.message_hides
  from public, anon, authenticated;

-- Remove the earlier browser-callable version of this file, if it was ever run.
drop policy if exists "Members read their chat messages" on public.messages;
drop function if exists public.is_chat_member(uuid);
drop function if exists public.fanly_peer(uuid);
drop function if exists public.find_match(text[]);
drop function if exists public.cancel_match();
drop function if exists public.send_message(uuid, text);
drop function if exists public.my_chats();
drop function if exists public.block_peer(uuid);
drop function if exists public.report_peer(uuid);

-- These two now return more columns (edited, deleted, read), so the old shape
-- is removed first; they are created again below, inside this same run.
drop function if exists public.fanly_chat_messages(uuid, uuid);
drop function if exists public.fanly_my_chats(uuid);

-- ---------------------------------------------------------------- helpers

-- p_uid is always the fan the app's server has just verified, never a value
-- that came from the browser.

-- The other fan in a chat p_uid belongs to; fails for anyone else.
create or replace function public.fanly_peer(p_uid uuid, p_chat_id uuid)
returns uuid
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_peer uuid;
begin
  if p_uid is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;
  if not exists (
    select 1 from public.chat_members m where m.chat_id = p_chat_id and m.user_id = p_uid
  ) then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  select m.user_id into v_peer
  from public.chat_members m
  where m.chat_id = p_chat_id and m.user_id <> p_uid
  limit 1;
  if v_peer is null then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  return v_peer;
end;
$$;

-- ---------------------------------------------------------------- matching

-- Called repeatedly while waiting. Returns the chat id once two fans who share
-- an artist are paired, otherwise null (and keeps the fan in the queue).
create or replace function public.fanly_find_match(p_uid uuid, p_artist_ids text[])
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_mine public.match_queue;
  v_peer public.match_queue;
  v_artist text;
  v_chat uuid;
begin
  if p_uid is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;
  if p_artist_ids is null
     or cardinality(p_artist_ids) not between 1 and 4
     or exists (select 1 from unnest(p_artist_ids) a where a is null or a !~ '^[a-z]{2,24}$') then
    raise exception 'invalid_artists' using errcode = '22023';
  end if;

  -- One pairing at a time, so two fans can never grab the same partner.
  perform pg_advisory_xact_lock(hashtext('fanly_match'));

  select * into v_mine from public.match_queue q where q.user_id = p_uid;
  if found and v_mine.matched_chat_id is not null then
    delete from public.match_queue q where q.user_id = p_uid;
    return v_mine.matched_chat_id;
  end if;

  select q.* into v_peer
  from public.match_queue q
  where q.user_id <> p_uid
    and q.matched_chat_id is null
    and q.seen_at > now() - interval '15 seconds'
    and q.artist_ids && p_artist_ids
    and not exists (
      select 1 from public.blocks b
      where (b.blocker_id = p_uid and b.blocked_id = q.user_id)
         or (b.blocker_id = q.user_id and b.blocked_id = p_uid)
    )
    and not exists (
      select 1
      from public.chat_members a
      join public.chat_members b on b.chat_id = a.chat_id
      where a.user_id = p_uid and b.user_id = q.user_id
    )
  order by q.created_at
  limit 1;

  if not found then
    insert into public.match_queue (user_id, artist_ids)
    values (p_uid, p_artist_ids)
    on conflict (user_id) do update
      set artist_ids = excluded.artist_ids, seen_at = now();
    return null;
  end if;

  -- The shared artist, preferring the caller's own order (favourite first).
  select t.a into v_artist
  from unnest(p_artist_ids) with ordinality as t(a, ord)
  where t.a = any (v_peer.artist_ids)
  order by t.ord
  limit 1;

  insert into public.chats (artist_id) values (v_artist) returning id into v_chat;
  insert into public.chat_members (chat_id, user_id, alias_no) values
    (v_chat, p_uid, 100 + floor(random() * 900)::int),
    (v_chat, v_peer.user_id, 100 + floor(random() * 900)::int);

  update public.match_queue q set matched_chat_id = v_chat where q.user_id = v_peer.user_id;
  delete from public.match_queue q where q.user_id = p_uid;
  return v_chat;
end;
$$;

create or replace function public.fanly_cancel_match(p_uid uuid)
returns void
language sql
security definer
set search_path = ''
as $$
  delete from public.match_queue q
  where q.user_id = p_uid and q.matched_chat_id is null;
$$;

-- ---------------------------------------------------------------- messages

-- The sender is always the verified fan. The new message is then pushed live
-- to the private inbox of each of the two members (Supabase Realtime).
create or replace function public.fanly_send_message(p_uid uuid, p_chat_id uuid, p_body text)
returns public.messages
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_peer uuid := public.fanly_peer(p_uid, p_chat_id);
  v_body text := btrim(coalesce(p_body, ''));
  v_row public.messages;
begin
  if char_length(v_body) not between 1 and 2000 then
    raise exception 'invalid_body' using errcode = '22023';
  end if;
  if exists (
    select 1 from public.blocks b
    where (b.blocker_id = p_uid and b.blocked_id = v_peer)
       or (b.blocker_id = v_peer and b.blocked_id = p_uid)
  ) then
    raise exception 'blocked' using errcode = '42501';
  end if;

  insert into public.messages (chat_id, sender_id, body)
  values (p_chat_id, p_uid, v_body)
  returning * into v_row;
  update public.chats c set last_message_at = v_row.created_at where c.id = p_chat_id;

  -- A stored message is never lost because the live push failed.
  begin
    perform realtime.send(to_jsonb(v_row), 'message', 'fanly:' || v_peer::text, true);
    perform realtime.send(to_jsonb(v_row), 'message', 'fanly:' || p_uid::text, true);
  exception when others then
    null;
  end;
  return v_row;
end;
$$;

-- What a member may see of a message: a message deleted for everyone has no words.
create or replace function public.fanly_message_view(p_row public.messages)
returns jsonb
language sql
immutable
set search_path = ''
as $$
  select jsonb_build_object(
    'id', p_row.id,
    'chat_id', p_row.chat_id,
    'sender_id', p_row.sender_id,
    'body', case when p_row.deleted_at is null then p_row.body else '' end,
    'created_at', p_row.created_at,
    'edited_at', p_row.edited_at,
    'deleted_at', p_row.deleted_at
  );
$$;

-- The history of one chat, oldest first (latest 500); only for its members.
-- Messages the fan deleted for themselves are left out.
create or replace function public.fanly_chat_messages(p_uid uuid, p_chat_id uuid)
returns table (
  id uuid,
  chat_id uuid,
  sender_id uuid,
  body text,
  created_at timestamptz,
  edited_at timestamptz,
  deleted_at timestamptz
)
language plpgsql
stable
security definer
set search_path = ''
as $$
#variable_conflict use_column
begin
  perform public.fanly_peer(p_uid, p_chat_id);
  return query
    select x.id, x.chat_id, x.sender_id,
      case when x.deleted_at is null then x.body else '' end,
      x.created_at, x.edited_at, x.deleted_at
    from (
      select m.* from public.messages m
      where m.chat_id = p_chat_id
        and not exists (
          select 1 from public.message_hides h
          where h.message_id = m.id and h.user_id = p_uid
        )
      order by m.created_at desc
      limit 500
    ) x
    order by x.created_at;
end;
$$;

-- The fan's chats, newest activity first.
create or replace function public.fanly_my_chats(p_uid uuid)
returns table (
  chat_id uuid,
  artist_id text,
  created_at timestamptz,
  peer_alias integer,
  last_body text,
  last_mine boolean,
  last_at timestamptz,
  blocked boolean,
  reported boolean,
  last_deleted boolean,
  peer_read_at timestamptz,
  peer_nickname text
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
    peer.alias_no,
    case when lm.deleted_at is null then lm.body else '' end,
    lm.sender_id = me.user_id,
    lm.created_at,
    exists (
      select 1 from public.blocks b
      where b.blocker_id = me.user_id and b.blocked_id = peer.user_id
    ),
    exists (
      select 1 from public.reports r
      where r.chat_id = c.id and r.reporter_id = me.user_id
    ),
    lm.deleted_at is not null,
    peer.read_at,
    me.peer_nickname
  from public.chat_members me
  join public.chats c on c.id = me.chat_id
  join public.chat_members peer on peer.chat_id = c.id and peer.user_id <> me.user_id
  left join lateral (
    select m.body, m.sender_id, m.created_at, m.deleted_at
    from public.messages m
    where m.chat_id = c.id
      and not exists (
        select 1 from public.message_hides h
        where h.message_id = m.id and h.user_id = me.user_id
      )
    order by m.created_at desc
    limit 1
  ) lm on true
  where me.user_id = p_uid
  order by coalesce(lm.created_at, c.created_at) desc;
$$;

-- ---------------------------------------------------------------- nickname

-- The fan names the other fan of one of their chats; null or empty words remove
-- the name. Only the fan who gave it ever sees it. Returns what was kept.
create or replace function public.fanly_name_peer(p_uid uuid, p_chat_id uuid, p_nickname text)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_name text := nullif(left(btrim(regexp_replace(coalesce(p_nickname, ''), '\s+', ' ', 'g')), 20), '');
begin
  update public.chat_members set peer_nickname = v_name
  where chat_id = p_chat_id and user_id = p_uid;
  if not found then
    raise exception 'not a member of this chat';
  end if;
  return v_name;
end;
$$;

-- ---------------------------------------------------------------- edit / delete

-- Only the sender may change their own words, and never after deleting them.
-- Both fans get the change live.
create or replace function public.fanly_edit_message(p_uid uuid, p_message_id uuid, p_body text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_row public.messages;
  v_peer uuid;
  v_body text := btrim(coalesce(p_body, ''));
begin
  select * into v_row from public.messages m where m.id = p_message_id for update;
  if not found then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  v_peer := public.fanly_peer(p_uid, v_row.chat_id);
  if v_row.sender_id <> p_uid then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  if v_row.deleted_at is not null then
    raise exception 'deleted' using errcode = '22023';
  end if;
  if char_length(v_body) not between 1 and 2000 then
    raise exception 'invalid_body' using errcode = '22023';
  end if;
  if exists (
    select 1 from public.blocks b
    where (b.blocker_id = p_uid and b.blocked_id = v_peer)
       or (b.blocker_id = v_peer and b.blocked_id = p_uid)
  ) then
    raise exception 'blocked' using errcode = '42501';
  end if;

  update public.messages m set body = v_body, edited_at = now()
  where m.id = p_message_id
  returning * into v_row;

  begin
    perform realtime.send(public.fanly_message_view(v_row), 'update', 'fanly:' || v_peer::text, true);
    perform realtime.send(public.fanly_message_view(v_row), 'update', 'fanly:' || p_uid::text, true);
  exception when others then
    null;
  end;
  return public.fanly_message_view(v_row);
end;
$$;

-- p_everyone false: hide the message for this fan only (any member may).
-- p_everyone true: the sender removes it for both fans.
create or replace function public.fanly_delete_message(p_uid uuid, p_message_id uuid, p_everyone boolean)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_row public.messages;
  v_peer uuid;
begin
  select * into v_row from public.messages m where m.id = p_message_id for update;
  if not found then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  v_peer := public.fanly_peer(p_uid, v_row.chat_id);

  if p_everyone is not true then
    insert into public.message_hides (message_id, user_id)
    values (p_message_id, p_uid)
    on conflict do nothing;
    return public.fanly_message_view(v_row);
  end if;

  if v_row.sender_id <> p_uid then
    raise exception 'forbidden' using errcode = '42501';
  end if;
  update public.messages m set deleted_at = coalesce(m.deleted_at, now())
  where m.id = p_message_id
  returning * into v_row;

  begin
    perform realtime.send(public.fanly_message_view(v_row), 'update', 'fanly:' || v_peer::text, true);
    perform realtime.send(public.fanly_message_view(v_row), 'update', 'fanly:' || p_uid::text, true);
  exception when others then
    null;
  end;
  return public.fanly_message_view(v_row);
end;
$$;

-- ---------------------------------------------------------------- read / typing

-- The fan has the chat open: remember when, and tell the other fan live.
create or replace function public.fanly_mark_read(p_uid uuid, p_chat_id uuid)
returns timestamptz
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_peer uuid := public.fanly_peer(p_uid, p_chat_id);
  v_at timestamptz;
begin
  update public.chat_members m set read_at = now()
  where m.chat_id = p_chat_id and m.user_id = p_uid
  returning m.read_at into v_at;

  begin
    perform realtime.send(
      jsonb_build_object('chat_id', p_chat_id, 'read_at', v_at),
      'read', 'fanly:' || v_peer::text, true
    );
  exception when others then
    null;
  end;
  return v_at;
end;
$$;

-- "Typing…": nothing is stored, the other fan is only told live.
create or replace function public.fanly_typing(p_uid uuid, p_chat_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_peer uuid := public.fanly_peer(p_uid, p_chat_id);
begin
  if exists (
    select 1 from public.blocks b
    where (b.blocker_id = p_uid and b.blocked_id = v_peer)
       or (b.blocker_id = v_peer and b.blocked_id = p_uid)
  ) then
    return;
  end if;
  begin
    perform realtime.send(
      jsonb_build_object('chat_id', p_chat_id), 'typing', 'fanly:' || v_peer::text, true
    );
  exception when others then
    null;
  end;
end;
$$;

-- ---------------------------------------------------------------- block / report

create or replace function public.fanly_block_peer(p_uid uuid, p_chat_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_peer uuid := public.fanly_peer(p_uid, p_chat_id);
begin
  insert into public.blocks (blocker_id, blocked_id)
  values (p_uid, v_peer)
  on conflict do nothing;
end;
$$;

create or replace function public.fanly_report_peer(p_uid uuid, p_chat_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_peer uuid := public.fanly_peer(p_uid, p_chat_id);
begin
  insert into public.reports (chat_id, reporter_id, reported_id)
  values (p_chat_id, p_uid, v_peer)
  on conflict do nothing;
end;
$$;

-- Only the app's server may call the functions; browsers (anon and signed-in
-- fans alike) may not.
revoke all on function
  public.fanly_peer(uuid, uuid), public.fanly_find_match(uuid, text[]),
  public.fanly_cancel_match(uuid), public.fanly_send_message(uuid, uuid, text),
  public.fanly_chat_messages(uuid, uuid), public.fanly_my_chats(uuid),
  public.fanly_block_peer(uuid, uuid), public.fanly_report_peer(uuid, uuid),
  public.fanly_message_view(public.messages),
  public.fanly_edit_message(uuid, uuid, text),
  public.fanly_delete_message(uuid, uuid, boolean),
  public.fanly_mark_read(uuid, uuid), public.fanly_typing(uuid, uuid),
  public.fanly_name_peer(uuid, uuid, text)
  from public, anon, authenticated;
grant usage on schema public to service_role;
grant execute on function
  public.fanly_find_match(uuid, text[]),
  public.fanly_cancel_match(uuid), public.fanly_send_message(uuid, uuid, text),
  public.fanly_chat_messages(uuid, uuid), public.fanly_my_chats(uuid),
  public.fanly_block_peer(uuid, uuid), public.fanly_report_peer(uuid, uuid),
  public.fanly_edit_message(uuid, uuid, text),
  public.fanly_delete_message(uuid, uuid, boolean),
  public.fanly_mark_read(uuid, uuid), public.fanly_typing(uuid, uuid),
  public.fanly_name_peer(uuid, uuid, text)
  to service_role;

-- ---------------------------------------------------------------- realtime

-- Each fan may listen only to their own private inbox, "fanly:<their id>".
-- This is the Realtime service's own table, not the app's data.
drop policy if exists "Fans listen to their own inbox" on realtime.messages;
create policy "Fans listen to their own inbox" on realtime.messages
  for select to authenticated
  using (realtime.topic() = 'fanly:' || (select auth.uid())::text);

commit;
