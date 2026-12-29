-- The two original tables. They were made by hand in the Supabase dashboard
-- before migrations existed, so until now the migrations could not rebuild the
-- database from empty. Checked against the live structure on 2026-12-29: these
-- columns, keys and defaults match it.
--
-- Changes nothing on live, where both tables already exist with row level
-- security on. Columns added later (reserved_by, reserved_until, ...) are left
-- to the migrations that add them.
create table if not exists public.books (
  book_code text primary key,
  title text not null,
  author text,
  year_published text,
  published_by text,
  category text,
  tags text,
  summary text
);

create table if not exists public.copies (
  full_label text primary key,
  book_code text references public.books(book_code),
  location text,
  status text default 'available'
);

alter table public.books enable row level security;
alter table public.copies enable row level security;
