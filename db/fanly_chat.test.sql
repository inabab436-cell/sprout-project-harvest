-- Checks for db/fanly_chat.sql. Runs on a throwaway Postgres only (never on the
-- live project): it creates users and rolls everything back at the end.
\set ON_ERROR_STOP 1
begin;
insert into auth.users (id) values
  ('00000000-0000-0000-0000-00000000000a'),
  ('00000000-0000-0000-0000-00000000000b'),
  ('00000000-0000-0000-0000-00000000000c');
create temp table t (k text primary key, v text);
grant all on t to authenticated, anon, service_role;
\set a '''00000000-0000-0000-0000-00000000000a'''
\set b '''00000000-0000-0000-0000-00000000000b'''
\set c '''00000000-0000-0000-0000-00000000000c'''

create function pg_temp.expect_fail(p_sql text, p_like text) returns void language plpgsql as $$
begin
  begin
    execute p_sql;
  exception when others then
    if sqlerrm not like p_like then raise exception 'wrong error for [%]: %', p_sql, sqlerrm; end if;
    return;
  end;
  raise exception 'expected failure: %', p_sql;
end $$;
create function pg_temp.check(p_ok boolean, p_what text) returns void language plpgsql as $$
begin
  if p_ok is not true then raise exception 'FAILED: %', p_what; end if;
  raise notice 'ok: %', p_what;
end $$;

-- The app's server (service_role) acts for a fan it has verified.
set local role service_role;

-- A waits, B is paired with A, A learns of the same chat.
select pg_temp.check(public.fanly_find_match(:a, array['elissa','nancy']) is null, 'first fan waits');
insert into t select 'chat', public.fanly_find_match(:b, array['nancy'])::text;
select pg_temp.check((select v from t where k = 'chat') is not null, 'second fan is matched');
select pg_temp.check(public.fanly_find_match(:a, array['elissa','nancy'])::text = (select v from t where k = 'chat'), 'first fan gets the same chat');
select pg_temp.check((select artist_id from public.fanly_my_chats(:a)) = 'nancy', 'chat is about the shared artist');

-- Nickname: A names B in their chat; only A sees it; empty words remove it.
select pg_temp.check((select peer_nickname from public.fanly_my_chats(:a)) is null, 'no nickname until one is given');
select pg_temp.check(public.fanly_name_peer(:a, (select v from t where k = 'chat')::uuid, '  Night   Star  ') = 'Night Star', 'nickname is trimmed');
select pg_temp.check((select peer_nickname from public.fanly_my_chats(:a)) = 'Night Star', 'the fan sees the nickname they gave');
select pg_temp.check((select peer_nickname from public.fanly_my_chats(:b)) is null, 'the named fan never sees it');
select pg_temp.check(char_length(public.fanly_name_peer(:a, (select v from t where k = 'chat')::uuid, repeat('x', 40))) = 20, 'nickname is cut at 20 characters');
select pg_temp.expect_fail(format($q$select public.fanly_name_peer(%L, %L, 'x')$q$, '00000000-0000-0000-0000-00000000000c', (select v from t where k = 'chat')), '%not a member%');
select pg_temp.check(public.fanly_name_peer(:a, (select v from t where k = 'chat')::uuid, '   ') is null, 'empty nickname removes it');
select pg_temp.check((select peer_nickname from public.fanly_my_chats(:a)) is null, 'removed nickname is gone');

-- A sends; B reads it; both inboxes get the live push.
select pg_temp.check((public.fanly_send_message(:a, (select v from t where k='chat')::uuid, '  hi  ')).body = 'hi', 'message is trimmed and stored');
select pg_temp.check((select count(*) from public.fanly_chat_messages(:b, (select v from t where k='chat')::uuid)) = 1, 'other member reads the message');
select pg_temp.check((select sender_id from public.fanly_chat_messages(:b, (select v from t where k='chat')::uuid)) = :a, 'sender is the verified fan');
select pg_temp.check((select not last_mine from public.fanly_my_chats(:b)), 'inbox shows it as received');
select pg_temp.expect_fail($q$select public.fanly_send_message('00000000-0000-0000-0000-00000000000a', (select v from t where k='chat')::uuid, '   ')$q$, 'invalid_body');
reset role;
select pg_temp.check((select count(*) from realtime.sent where topic in ('fanly:' || :a, 'fanly:' || :b) and private) = 2, 'message pushed to both private inboxes');
set local role service_role;

-- Read ticks: single until the other fan opens the chat, then double.
select pg_temp.check((select peer_read_at from public.fanly_my_chats(:a)) is null, 'unread until the other fan opens the chat');
select pg_temp.check(public.fanly_mark_read(:b, (select v from t where k='chat')::uuid) is not null, 'the reader marks the chat read');
select pg_temp.check((select peer_read_at >= last_at from public.fanly_my_chats(:a)), 'the sender sees the message was read');
select pg_temp.expect_fail($q$select public.fanly_mark_read('00000000-0000-0000-0000-00000000000c', (select v from t where k='chat')::uuid)$q$, 'forbidden');

-- Typing is told to the other fan only, and never by a stranger.
select public.fanly_typing(:a, (select v from t where k='chat')::uuid);
select pg_temp.expect_fail($q$select public.fanly_typing('00000000-0000-0000-0000-00000000000c', (select v from t where k='chat')::uuid)$q$, 'forbidden');

-- Edit: only the sender, and the other fan sees it marked as edited.
insert into t select 'msg', (select id::text from public.fanly_chat_messages(:a, (select v from t where k='chat')::uuid));
select pg_temp.check((public.fanly_edit_message(:a, (select v from t where k='msg')::uuid, '  hello  '))->>'body' = 'hello', 'the sender edits their own message');
select pg_temp.check((select body = 'hello' and edited_at is not null from public.fanly_chat_messages(:b, (select v from t where k='chat')::uuid)), 'the other fan sees the edit, marked edited');
select pg_temp.expect_fail($q$select public.fanly_edit_message('00000000-0000-0000-0000-00000000000b', (select v from t where k='msg')::uuid, 'x')$q$, 'forbidden');
select pg_temp.expect_fail($q$select public.fanly_edit_message('00000000-0000-0000-0000-00000000000c', (select v from t where k='msg')::uuid, 'x')$q$, 'forbidden');
select pg_temp.expect_fail($q$select public.fanly_edit_message('00000000-0000-0000-0000-00000000000a', (select v from t where k='msg')::uuid, '   ')$q$, 'invalid_body');

-- Delete for me: gone for that fan only.
select public.fanly_delete_message(:b, (select v from t where k='msg')::uuid, false);
select pg_temp.check((select count(*) from public.fanly_chat_messages(:b, (select v from t where k='chat')::uuid)) = 0, 'deleted for me: gone for me');
select pg_temp.check((select last_body is null from public.fanly_my_chats(:b)), 'deleted for me: gone from my inbox line');
select pg_temp.check((select count(*) from public.fanly_chat_messages(:a, (select v from t where k='chat')::uuid)) = 1, 'deleted for me: the other fan still has it');
select pg_temp.expect_fail($q$select public.fanly_delete_message('00000000-0000-0000-0000-00000000000c', (select v from t where k='msg')::uuid, false)$q$, 'forbidden');

-- Delete for everyone: only the sender; the words are gone for both, kept for the owner.
select pg_temp.expect_fail($q$select public.fanly_delete_message('00000000-0000-0000-0000-00000000000b', (select v from t where k='msg')::uuid, true)$q$, 'forbidden');
select pg_temp.check((public.fanly_delete_message(:a, (select v from t where k='msg')::uuid, true))->>'body' = '', 'the sender deletes for everyone');
select pg_temp.check((select body = '' and deleted_at is not null from public.fanly_chat_messages(:a, (select v from t where k='chat')::uuid)), 'deleted for everyone: no words left for fans');
select pg_temp.check((select last_deleted and last_body = '' from public.fanly_my_chats(:a)), 'deleted for everyone: inbox line says deleted');
select pg_temp.expect_fail($q$select public.fanly_edit_message('00000000-0000-0000-0000-00000000000a', (select v from t where k='msg')::uuid, 'x')$q$, 'deleted');
reset role;
select pg_temp.check((select body from public.messages where id = (select v from t where k='msg')::uuid) = 'hello', 'the owner still has the original words');
select pg_temp.check((select count(*) from realtime.sent where event = 'typing' and topic = 'fanly:' || :b) = 1, 'typing pushed to the other fan only');
select pg_temp.check((select count(*) from realtime.sent where event = 'read' and topic = 'fanly:' || :a) = 1, 'read pushed to the sender');
select pg_temp.check((select count(*) from realtime.sent where event = 'update') = 4, 'edit and delete pushed to both fans');
set local role service_role;

-- C is a stranger: sees nothing, cannot read, write, block or report.
select pg_temp.check((select count(*) from public.fanly_my_chats(:c)) = 0, 'stranger has no chats');
select pg_temp.expect_fail($q$select * from public.fanly_chat_messages('00000000-0000-0000-0000-00000000000c', (select v from t where k='chat')::uuid)$q$, 'forbidden');
select pg_temp.expect_fail($q$select public.fanly_send_message('00000000-0000-0000-0000-00000000000c', (select v from t where k='chat')::uuid, 'x')$q$, 'forbidden');
select pg_temp.expect_fail($q$select public.fanly_block_peer('00000000-0000-0000-0000-00000000000c', (select v from t where k='chat')::uuid)$q$, 'forbidden');
select pg_temp.expect_fail($q$select public.fanly_report_peer('00000000-0000-0000-0000-00000000000c', (select v from t where k='chat')::uuid)$q$, 'forbidden');
select pg_temp.expect_fail($q$select public.fanly_find_match('00000000-0000-0000-0000-00000000000c', array['DROP TABLE'])$q$, 'invalid_artists');
select pg_temp.expect_fail($q$select public.fanly_find_match(null, array['nancy'])$q$, 'not_authenticated');

-- Report twice counts once; block stops messages both ways and future matches.
select public.fanly_report_peer(:b, (select v from t where k='chat')::uuid);
select public.fanly_report_peer(:b, (select v from t where k='chat')::uuid);
select public.fanly_block_peer(:b, (select v from t where k='chat')::uuid);
select pg_temp.check((select blocked and reported from public.fanly_my_chats(:b)), 'blocker sees chat as blocked and reported');
select pg_temp.expect_fail($q$select public.fanly_send_message('00000000-0000-0000-0000-00000000000b', (select v from t where k='chat')::uuid, 'x')$q$, 'blocked');
select pg_temp.expect_fail($q$select public.fanly_send_message('00000000-0000-0000-0000-00000000000a', (select v from t where k='chat')::uuid, 'x')$q$, 'blocked');
select pg_temp.check((select not blocked from public.fanly_my_chats(:a)), 'blocked fan is not told');
select pg_temp.check(public.fanly_find_match(:a, array['nancy']) is null, 'blocked fan waits');
select pg_temp.check(public.fanly_find_match(:b, array['nancy']) is null, 'blocked pair is never matched again');
reset role;
select pg_temp.check((select count(*) from public.reports) = 1, 'one report stored');

-- Browsers can do nothing, signed in or not.
set local role authenticated;
set local "request.jwt.claim.sub" = '00000000-0000-0000-0000-00000000000a';
select pg_temp.expect_fail($q$select public.fanly_my_chats('00000000-0000-0000-0000-00000000000a')$q$, '%permission denied%');
select pg_temp.expect_fail($q$select public.fanly_send_message('00000000-0000-0000-0000-00000000000a', (select v from t where k='chat')::uuid, 'x')$q$, '%permission denied%');
select pg_temp.expect_fail($q$select public.fanly_find_match('00000000-0000-0000-0000-00000000000a', array['nancy'])$q$, '%permission denied%');
select pg_temp.expect_fail($q$select * from public.messages$q$, '%permission denied%');
select pg_temp.expect_fail($q$select * from public.chat_members$q$, '%permission denied%');
select pg_temp.expect_fail($q$select * from public.message_hides$q$, '%permission denied%');
select pg_temp.expect_fail($q$select public.fanly_name_peer('00000000-0000-0000-0000-00000000000a', (select v from t where k='chat')::uuid, 'x')$q$, '%permission denied%');
select pg_temp.expect_fail($q$select public.fanly_edit_message('00000000-0000-0000-0000-00000000000a', (select v from t where k='msg')::uuid, 'x')$q$, '%permission denied%');
select pg_temp.expect_fail($q$select public.fanly_delete_message('00000000-0000-0000-0000-00000000000a', (select v from t where k='msg')::uuid, true)$q$, '%permission denied%');
select pg_temp.expect_fail($q$select public.fanly_mark_read('00000000-0000-0000-0000-00000000000a', (select v from t where k='chat')::uuid)$q$, '%permission denied%');
select pg_temp.expect_fail($q$select public.fanly_typing('00000000-0000-0000-0000-00000000000a', (select v from t where k='chat')::uuid)$q$, '%permission denied%');
reset role;
set local role anon;
select pg_temp.expect_fail($q$select public.fanly_my_chats('00000000-0000-0000-0000-00000000000a')$q$, '%permission denied%');
select pg_temp.expect_fail($q$select * from public.messages$q$, '%permission denied%');
reset role;
rollback;
