-- Checks for db/fanly_admin.sql. Runs on a throwaway Postgres only (never on the
-- live project): everything is rolled back at the end.
\set ON_ERROR_STOP 1
begin;
insert into auth.users (id, email, is_anonymous) values
  ('00000000-0000-0000-0000-00000000000a', 'a@example.com', false),
  ('00000000-0000-0000-0000-00000000000b', null, true),
  ('00000000-0000-0000-0000-00000000000c', null, true);
\set a '''00000000-0000-0000-0000-00000000000a'''
\set b '''00000000-0000-0000-0000-00000000000b'''
\set c '''00000000-0000-0000-0000-00000000000c'''
create function pg_temp.check(p_ok boolean, p_what text) returns void language plpgsql as $$
begin
  if p_ok is not true then raise exception 'FAILED: %', p_what; end if;
  raise notice 'ok: %', p_what;
end $$;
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

set local role service_role;
select public.fanly_find_match(:a, array['nancy']);
select public.fanly_find_match(:b, array['nancy']);
select public.fanly_find_match(:c, array['elissa']);
select public.fanly_send_message(:a, (select chat_id from public.fanly_my_chats(:a)), 'hello');
select public.fanly_report_peer(:b, (select chat_id from public.fanly_my_chats(:b)));
select public.fanly_touch_presence(:a);
select public.fanly_touch_presence(:b);

select pg_temp.check((public.fanly_admin_overview() ->> 'online')::int = 2, 'two fans online');
select pg_temp.check((public.fanly_admin_overview() ->> 'online_registered')::int = 1, 'one of them registered');
select pg_temp.check((public.fanly_admin_overview() ->> 'registered')::int = 1, 'one registered account');
select pg_temp.check((public.fanly_admin_overview() ->> 'open_reports')::int = 1, 'one open report');
select pg_temp.check(public.fanly_admin_overview() -> 'artists' = '[{"artist_id":"nancy","chats":1,"fans":2}]'::jsonb, 'fans and chats per artist');
select pg_temp.check((select count(*) from public.fanly_admin_chats()) = 1, 'panel lists every chat');
select pg_temp.check((select jsonb_array_length(members) from public.fanly_admin_chats()) = 2, 'chat shows both fans');
select pg_temp.check((select message_count from public.fanly_admin_chats()) = 1, 'chat counts its messages');
select pg_temp.check((select body from public.fanly_admin_messages((select chat_id from public.fanly_admin_chats()))) = 'hello', 'panel reads the messages');
select pg_temp.check((select reported_email from public.fanly_admin_reports()) = 'a@example.com', 'report names the reported account');
select pg_temp.check((select reports_against from public.fanly_admin_reports()) = 1, 'report counts reports against the fan');
select public.fanly_admin_handle_report((select id from public.fanly_admin_reports()), true);
select pg_temp.check((public.fanly_admin_overview() ->> 'open_reports')::int = 0, 'handled report is no longer open');
select pg_temp.check((select count(*) from public.fanly_admin_accounts()) = 1, 'accounts list leaves guests out');
select pg_temp.check((select online and chats = 1 from public.fanly_admin_accounts()), 'account shows online and its chats');

-- Last seen: a member learns when the other fan was here; a stranger learns nothing.
select pg_temp.check(public.fanly_peer_seen(:a, (select chat_id from public.fanly_my_chats(:a))) is not null, 'a member sees when the other fan was last here');
select pg_temp.expect_fail($q$select public.fanly_peer_seen('00000000-0000-0000-0000-00000000000c', (select chat_id from public.fanly_my_chats('00000000-0000-0000-0000-00000000000a')))$q$, 'forbidden%');

-- Wrong passwords: five tries, then refused; a new window starts clean.
select pg_temp.check((select bool_and(public.take_sign_in_attempt('k', 5, interval '15 minutes')) from generate_series(1, 5)), 'five attempts allowed');
select pg_temp.check(not public.take_sign_in_attempt('k', 5, interval '15 minutes'), 'sixth attempt refused');
select public.clear_sign_in_attempts(array['k']);
select pg_temp.check(public.take_sign_in_attempt('k', 5, interval '15 minutes'), 'attempts cleared after a correct password');

-- Browsers (anon and signed-in fans) can call none of it and read no table.
set local role authenticated;
select pg_temp.expect_fail('select public.fanly_admin_overview()', 'permission denied%');
select pg_temp.expect_fail('select * from public.fanly_admin_chats()', 'permission denied%');
select pg_temp.expect_fail('select * from public.fanly_admin_accounts()', 'permission denied%');
select pg_temp.expect_fail($q$select public.take_sign_in_attempt('k', 5, interval '1 minute')$q$, 'permission denied%');
select pg_temp.expect_fail('select * from public.fan_presence', 'permission denied%');
select pg_temp.expect_fail($q$select public.fanly_peer_seen('00000000-0000-0000-0000-00000000000a', '00000000-0000-0000-0000-00000000000a')$q$, 'permission denied%');
set local role anon;
select pg_temp.expect_fail('select * from public.fanly_admin_reports()', 'permission denied%');
select pg_temp.expect_fail('select * from public.sign_in_attempts', 'permission denied%');
reset role;
rollback;
