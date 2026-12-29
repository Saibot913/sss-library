-- Access rules, tested by trying to break them as each kind of visitor:
-- signed out (anon), a patron, another patron, and staff.
-- Run with `pnpm test:db`. Everything rolls back at the end.
\set ON_ERROR_STOP on
begin;

-- ── Made-up people and loans ────────────────────────────────────────────────
insert into auth.users (id, email, aud, role) values
  ('00000000-0000-0000-0000-00000000000a', 'patron-a@example.invalid', 'authenticated', 'authenticated'),
  ('00000000-0000-0000-0000-00000000000b', 'patron-b@example.invalid', 'authenticated', 'authenticated'),
  ('00000000-0000-0000-0000-00000000000c', 'staff-c@example.invalid', 'authenticated', 'authenticated');
update public.profiles set first_name = 'Pat', last_name = 'Example', phone = '555-0100' where email like '%@example.invalid';
insert into public.staff (email) values ('staff-c@example.invalid');

insert into public.books (book_code, title) values ('RLS', 'Access Test Book');
insert into public.copies (full_label, book_code, status, reserved_by, reserved_until) values
  ('RLS.A-LOAN', 'RLS', 'checked_out', null, null),
  ('RLS.B-LOAN', 'RLS', 'checked_out', null, null),
  ('RLS.A-HOLD', 'RLS', 'reserved', '00000000-0000-0000-0000-00000000000a', now() + interval '5 days'),
  ('RLS.FREE', 'RLS', 'available', null, null);
insert into public.checkouts (full_label, user_id) values
  ('RLS.A-LOAN', '00000000-0000-0000-0000-00000000000a'),
  ('RLS.B-LOAN', '00000000-0000-0000-0000-00000000000b');
insert into public.waitlist (book_code, user_id, email, first_name, last_name, phone) values
  ('RLS', '00000000-0000-0000-0000-00000000000a', 'patron-a@example.invalid', 'Pat', 'Example', '555-0100'),
  ('RLS', '00000000-0000-0000-0000-00000000000b', 'patron-b@example.invalid', 'Pat', 'Example', '555-0100');
insert into public.reviews (book_code, reviewer_name, review_text) values ('RLS', 'Nobody', 'Fine.');
insert into public.page_views (session_id, path) values ('s', '/');

-- Become a visitor: 'anon', or a user id's last letter.
create function public.test_become(who text) returns void language plpgsql as $$
begin
  if who = 'anon' then
    perform set_config('request.jwt.claims', '{"role":"anon"}', true);
    set local role anon;
  else
    perform set_config('request.jwt.claims', json_build_object('role', 'authenticated', 'sub', '00000000-0000-0000-0000-00000000000' || who)::text, true);
    set local role authenticated;
  end if;
end $$;

-- ── Nothing new slips in unprotected ────────────────────────────────────────
do $$
declare
  unprotected text;
  unlisted text;
begin
  select string_agg(relname, ', ') into unprotected from pg_class
    where relnamespace = 'public'::regnamespace and relkind in ('r', 'p') and not relrowsecurity;
  assert unprotected is null, 'tables without row level security: ' || unprotected;

  -- A function added later must be put in one of these groups, and tested below.
  select string_agg(proname, ', ') into unlisted from pg_proc p
    where pronamespace = 'public'::regnamespace and prosecdef and prorettype <> 'trigger'::regtype
      and has_function_privilege('authenticated', oid, 'execute')
      and proname <> all (array[
        -- open to everyone
        'home_top_checked_out_books', 'is_staff', 'release_expired_reservations',
        -- a patron's own books
        'check_out_reserved', 'checkout_book', 'is_on_waitlist', 'join_waitlist', 'leave_waitlist', 'my_active_checkouts',
        'my_active_reservations', 'my_checkout_history', 'release_reservation', 'reserve_copy', 'reserve_for_pickup', 'return_my_book',
        -- staff only
        'add_book', 'add_copy', 'add_review', 'add_staff', 'delete_review', 'list_staff', 'remove_staff', 'return_book',
        'staff_analytics', 'staff_dashboard_extra', 'staff_dashboard_stats', 'staff_list_checkouts', 'staff_list_ready_waitlist',
        'staff_list_reservations', 'staff_list_return_shelf', 'staff_release_reservation', 'staff_remove_waitlist_entry',
        'staff_reshelve_book', 'staff_return_book', 'update_book', 'update_copy']);
  assert unlisted is null, 'functions with no access test: ' || unlisted;
end $$;

-- ── Nobody writes to tables directly, not even staff: only through functions ──
do $$
declare
  who text;
  attempt text;
  changed int;
begin
  foreach who in array array['anon', 'a', 'c'] loop
    foreach attempt in array array[
      $q$insert into public.books (book_code, title) values ('X', 'X')$q$,
      $q$update public.books set title = 'X' where book_code = 'RLS'$q$,
      $q$delete from public.books where book_code = 'RLS'$q$,
      $q$insert into public.copies (full_label, book_code) values ('X', 'RLS')$q$,
      $q$update public.copies set status = 'available' where full_label = 'RLS.A-LOAN'$q$,
      $q$delete from public.copies where full_label = 'RLS.FREE'$q$,
      $q$insert into public.checkouts (full_label, user_id) values ('RLS.FREE', '00000000-0000-0000-0000-00000000000a')$q$,
      $q$update public.checkouts set returned_at = now()$q$,
      $q$delete from public.checkouts$q$,
      $q$insert into public.staff (email) values ('patron-a@example.invalid')$q$,
      $q$update public.staff set email = 'patron-a@example.invalid'$q$,
      $q$delete from public.staff$q$,
      $q$insert into public.waitlist (book_code, user_id, email, first_name, last_name, phone) values ('RLS', '00000000-0000-0000-0000-00000000000a', 'x', 'x', 'x', 'x')$q$,
      $q$update public.waitlist set joined_at = 'epoch'$q$,
      $q$delete from public.waitlist$q$,
      $q$insert into public.reviews (reviewer_name, review_text) values ('x', 'x')$q$,
      $q$update public.reviews set review_text = 'x'$q$,
      $q$delete from public.reviews$q$,
      $q$insert into public.page_views (session_id, path) values ('x', 'x')$q$,
      $q$delete from public.page_views$q$,
      $q$delete from public.profiles$q$
    ] loop
      changed := 0;
      begin
        perform public.test_become(who);
        execute attempt;
        get diagnostics changed = row_count;
      exception when insufficient_privilege then
        null; -- refused outright, which is also right
      end;
      reset role;
      assert changed = 0, format('%s was able to: %s', who, attempt);
    end loop;
  end loop;
end $$;

-- ── Staff-only functions refuse everyone else ───────────────────────────────
do $$
declare
  who text;
  attempt text;
  refused boolean;
  shown int;
begin
  foreach who in array array['anon', 'a'] loop
    foreach attempt in array array[
      $q$select public.add_book('X', 'X', 'X', 'X', 'X', 'X', 'X', 'X', 'X', 'X')$q$,
      $q$select public.add_copy('RLS', 'X', 'X')$q$,
      $q$select public.add_review('RLS', 'X', 'X')$q$,
      $q$select public.add_staff('patron-a@example.invalid')$q$,
      $q$select public.delete_review(id) from public.reviews$q$,
      $q$select public.remove_staff('staff-c@example.invalid')$q$,
      $q$select public.return_book('RLS.A-LOAN')$q$,
      $q$select public.staff_analytics()$q$,
      $q$select public.staff_dashboard_extra()$q$,
      $q$select public.staff_dashboard_stats()$q$,
      $q$select * from public.staff_list_checkouts()$q$,
      $q$select * from public.staff_list_reservations()$q$,
      $q$select * from public.staff_list_return_shelf()$q$,
      $q$select public.staff_release_reservation('RLS.A-HOLD')$q$,
      $q$select public.staff_remove_waitlist_entry(gen_random_uuid())$q$,
      $q$select public.staff_reshelve_book('RLS.FREE')$q$,
      $q$select * from public.staff_return_book('RLS.A-LOAN')$q$,
      $q$select public.update_book('RLS', 'X', 'X', 'X', 'X', 'X', 'X', 'X')$q$,
      $q$select public.update_copy('RLS.FREE', 'X', 'lost')$q$
    ] loop
      refused := false;
      begin
        perform public.test_become(who);
        execute attempt;
      exception when others then
        refused := sqlerrm ilike '%only staff%' or sqlstate = '42501';
        if not refused then raise; end if;
      end;
      reset role;
      assert refused, format('%s was allowed to: %s', who, attempt);
    end loop;

    -- These two answer with nothing instead of an error.
    perform public.test_become(who);
    select (select count(*) from public.list_staff()) + (select count(*) from public.staff_list_ready_waitlist()) into shown;
    assert not public.is_staff(), who || ' counts as staff';
    reset role;
    assert shown = 0, who || ' can list staff or the waitlist';
  end loop;
end $$;

-- ── Signed out ──────────────────────────────────────────────────────────────
do $$
declare
  blocked boolean := false;
  fn text;
begin
  perform public.test_become('anon');
  assert (select count(*) from public.books where book_code = 'RLS') = 1, 'anon can browse books';
  assert (select count(full_label) from public.copies where book_code = 'RLS') = 4, 'anon can see availability';
  assert (select count(*) from public.reviews where book_code = 'RLS') = 1, 'anon can read reviews';
  assert (select count(*) from public.checkouts) = 0, 'anon can see loans';
  assert (select count(*) from public.profiles) = 0, 'anon can see profiles';
  assert (select count(*) from public.waitlist) = 0, 'anon can see the waitlist';
  assert (select count(*) from public.staff) = 0, 'anon can see staff emails';
  assert (select count(*) from public.page_views) = 0, 'anon can see page views';
  begin
    perform reserved_by from public.copies;
  exception when insufficient_privilege then blocked := true;
  end;
  assert blocked, 'anon can see who reserved a copy';
  reset role;

  foreach fn in array array['reserve_copy(text)', 'reserve_for_pickup(text)', 'check_out_reserved(text)', 'checkout_book(text)',
                            'return_my_book(text)', 'release_reservation(text)', 'record_page_view(text,text)'] loop
    assert not has_function_privilege('anon', 'public.' || fn, 'execute'), 'anon can run ' || fn;
  end loop;
end $$;

-- ── A patron sees their own things and nobody else's ────────────────────────
do $$
declare
  blocked boolean := false;
  changed int;
begin
  perform public.test_become('a');
  assert (select array_agg(full_label) from public.checkouts) = '{RLS.A-LOAN}', 'A sees exactly their own loan';
  assert (select array_agg(email) from public.profiles) = '{patron-a@example.invalid}', 'A sees exactly their own profile';
  assert (select array_agg(email) from public.waitlist) = '{patron-a@example.invalid}', 'A sees exactly their own waitlist entry';
  assert (select count(*) from public.staff) = 0, 'A can see staff emails';
  assert (select array_agg(full_label) from public.my_active_checkouts()) = '{RLS.A-LOAN}', 'A''s loans page';
  assert (select array_agg(full_label) from public.my_active_reservations()) = '{RLS.A-HOLD}', 'A''s reservations page';
  begin
    perform reserved_by from public.copies;
  exception when insufficient_privilege then blocked := true;
  end;
  assert blocked, 'A can see who reserved a copy';

  update public.profiles set phone = '555-0199' where id = auth.uid();
  get diagnostics changed = row_count;
  assert changed = 1, 'A can edit their own profile';
  update public.profiles set phone = '000' where email = 'patron-b@example.invalid';
  get diagnostics changed = row_count;
  assert changed = 0, 'A can edit B''s profile';
  reset role;
end $$;

-- ── Another patron can't touch the first one's books ────────────────────────
do $$
declare
  attempt text;
  refused boolean;
begin
  foreach attempt in array array[
    $q$select public.return_my_book('RLS.A-LOAN')$q$,
    $q$select public.check_out_reserved('RLS.A-HOLD')$q$,
    $q$select public.reserve_copy('RLS.A-HOLD')$q$,
    $q$select public.reserve_for_pickup('RLS.A-HOLD')$q$,
    $q$select public.checkout_book('RLS.A-HOLD')$q$
  ] loop
    refused := false;
    begin
      perform public.test_become('b');
      execute attempt;
    exception when raise_exception then refused := true;
    end;
    reset role;
    assert refused, 'B was allowed to: ' || attempt;
  end loop;

  perform public.test_become('b');
  perform public.release_reservation('RLS.A-HOLD'); -- quietly does nothing
  perform public.leave_waitlist('RLS');             -- only ever B's own entry
  reset role;
  assert (select reserved_by from public.copies where full_label = 'RLS.A-HOLD') = '00000000-0000-0000-0000-00000000000a', 'B released A''s hold';
  assert (select status from public.copies where full_label = 'RLS.A-LOAN') = 'checked_out', 'B changed A''s loan';
  assert (select array_agg(email) from public.waitlist where book_code = 'RLS') = '{patron-a@example.invalid}', 'B left only their own waitlist entry';
end $$;

-- ── Staff see everything, and a loan goes all the way round ─────────────────
do $$ begin
  perform public.test_become('c');
  assert public.is_staff(), 'C is staff';
  assert (select count(*) from public.checkouts where full_label like 'RLS.%') = 2, 'staff see every loan';
  assert (select array_agg(email) from public.profiles) = '{staff-c@example.invalid}', 'staff read patrons through functions, not the profiles table';
  assert 'staff-c@example.invalid' in (select email from public.list_staff()), 'staff can list staff';
  assert (select count(*) from public.staff_list_checkouts() where full_label like 'RLS.%') = 2, 'staff loans page';

  perform public.test_become('a');
  perform public.check_out_reserved('RLS.A-HOLD');
  perform public.return_my_book('RLS.A-HOLD');
  perform public.test_become('c');
  assert (select count(*) from public.staff_list_return_shelf() where full_label = 'RLS.A-HOLD') = 1, 'returned book is on the return shelf';
  perform public.staff_reshelve_book('RLS.A-HOLD');
  reset role;
  assert (select status from public.copies where full_label = 'RLS.A-HOLD') = 'available', 'reshelved book can be borrowed again';
end $$;

rollback;
\echo 'Access rules: all checks passed'
