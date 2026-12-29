-- Makes the live database and these migrations agree again. Rebuilding from
-- empty on 2026-12-29 showed a few differences; none is used by the app.

-- Already gone from live. Staff look patrons up through the staff_* functions,
-- so they don't need to read every profile directly, and copies are readable by
-- everyone anyway.
drop policy if exists "Staff can view all profiles" on public.profiles;
drop policy if exists "Staff can view active reservations" on public.copies;

-- Already so on live: staff are added and removed through add_staff() and
-- remove_staff() only.
revoke insert, update, delete on public.staff from anon, authenticated;
create unique index if not exists staff_email_unique on public.staff (lower(email));

-- Left over on live from before my_active_reservations() replaced it.
drop function if exists public.my_active_holds();
