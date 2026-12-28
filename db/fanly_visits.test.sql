-- Checks for db/fanly_visits.sql. Runs on a throwaway Postgres only (never on the
-- live project): everything is rolled back at the end.
\set ON_ERROR_STOP 1
begin;
\set a '''00000000-0000-0000-0000-00000000000a'''
\set b '''00000000-0000-0000-0000-00000000000b'''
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
select public.fanly_touch_visit(:a, 'EG', 'Cairo', 'Africa/Cairo');
select public.fanly_touch_visit(:b, null, null, 'Asia/Riyadh');
reset role;
select pg_temp.check((select count(*) = 2 and sum(seconds) = 0 from public.app_visits), 'two people, two visits');
update public.app_visits set last_at = now() - interval '30 seconds' where visitor_id = :a;
select public.fanly_touch_visit(:a, 'EG', 'Cairo', 'Africa/Cairo');
select pg_temp.check((select seconds = 30 from public.app_visits where visitor_id = :a), 'time in front counts');
update public.app_visits set last_at = now() - interval '10 minutes' where visitor_id = :a;
select public.fanly_touch_visit(:a, 'EG', 'Cairo', 'Africa/Cairo');
select pg_temp.check((select seconds = 30 from public.app_visits where visitor_id = :a), 'time away does not count, same visit');
update public.app_visits set last_at = now() - interval '31 minutes', started_at = now() - interval '1 hour' where visitor_id = :a;
select public.fanly_touch_visit(:a, 'EG', 'Cairo', 'Africa/Cairo');
select pg_temp.check((select count(*) = 2 from public.app_visits where visitor_id = :a), 'back after half an hour is a new visit');
set local role service_role;
select pg_temp.check((
  select (d->>'visitors')::int = 2 and (d->>'visits')::int = 3 and (d->>'here_now')::int = 2
    and d->'countries' = '[{"country": "EG", "visitors": 1}]'::jsonb
    and jsonb_array_length(d->'recent') = 3 and (d->>'average_seconds')::int = 10
  from public.fanly_admin_visits() d), 'the panel counts people once and lists every visit');
set local role authenticated;
select pg_temp.expect_fail('select public.fanly_admin_visits()', 'permission denied%');
select pg_temp.expect_fail('select * from public.app_visits', 'permission denied%');
set local role anon;
select pg_temp.expect_fail($q$select public.fanly_touch_visit('00000000-0000-0000-0000-00000000000a', null, null, null)$q$, 'permission denied%');
reset role;
rollback;
