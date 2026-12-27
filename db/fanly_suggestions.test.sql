-- Checks for db/fanly_suggestions.sql. Runs on a throwaway Postgres only (never on the
-- live project): everything is rolled back at the end.
\set ON_ERROR_STOP 1
begin;
insert into auth.users (id) values
  ('00000000-0000-0000-0000-00000000000a'), ('00000000-0000-0000-0000-00000000000b');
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
select pg_temp.check(public.fanly_suggest_artist(:a, 'Fairuz'), 'a fan suggests an artist');
select public.fanly_suggest_artist(:a, 'fairuz');
select pg_temp.check((select fans from public.fanly_admin_suggestions()) = 1, 'the same fan counts once');
select public.fanly_suggest_artist(:b, 'FAIRUZ');
select pg_temp.check((select fans = 2 and not handled from public.fanly_admin_suggestions()), 'two fans, one line, still new');
select public.fanly_admin_handle_suggestion('Fairuz', true);
select pg_temp.check((select handled from public.fanly_admin_suggestions()), 'marked reviewed');
select public.fanly_suggest_artist(:a, 'name ' || n) from generate_series(1, 9) n;
select pg_temp.check(not public.fanly_suggest_artist(:a, 'one more'), 'the 11th in a day is refused');
select pg_temp.check(public.fanly_suggest_artist(:b, 'one more'), 'another fan is not affected');
reset role;
delete from auth.users where id = :b;
select pg_temp.check((select count(*) from public.fanly_admin_suggestions()) = 11, 'suggestions outlive their fan');
set local role authenticated;
select pg_temp.expect_fail('select * from public.fanly_admin_suggestions()', 'permission denied%');
select pg_temp.expect_fail('select * from public.artist_suggestions', 'permission denied%');
set local role anon;
select pg_temp.expect_fail($q$select public.fanly_suggest_artist('00000000-0000-0000-0000-00000000000a', 'x y')$q$, 'permission denied%');
reset role;
rollback;
