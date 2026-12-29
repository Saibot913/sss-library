-- Made-up catalog for the local test database. No real books or people.
-- Loaded by `supabase start` and `supabase db reset`; never sent to live.
insert into public.books (book_code, title, author, year_published, published_by, category, tags, summary) values
  ('TST01', 'Gita for Test Readers', 'A. Example', '1990', 'Sample Press', 'Scripture', 'gita, duty', 'A pretend commentary used by the tests.'),
  ('TST02', 'The Borrowed Lamp', 'B. Placeholder', '1984', 'Sample Press', 'Stories', 'light, service', 'Short invented stories about lending things.'),
  ('TST03', 'Songs Nobody Wrote', 'C. Sample', '2001', 'Mock House', 'Devotional Songs', 'music, bhajans', 'A songbook with no songs in it.'),
  ('TST04', 'Letters to an Empty Shelf', 'B. Placeholder', '1977', 'Mock House', 'Stories', 'letters, patience', 'Invented letters from a librarian.'),
  ('TST05', 'A Short Course in Kindness', 'D. Fixture', '2010', 'Sample Press', 'Education', 'values, children', 'Lesson plans for an imaginary class.'),
  ('TST06', 'Walking to the Library', 'E. Stub', '1995', 'Mock House', 'Biography', 'service, travel', 'The life of a person who never existed.'),
  -- Gaps on purpose: the real catalog has books with no author, year or summary.
  ('TST07', 'Untitled Pamphlet', null, null, null, null, null, null);

insert into public.copies (full_label, book_code, location, status) values
  ('TST01.01', 'TST01', '1.1', 'available'),
  ('TST01.02', 'TST01', '1.1', 'available'),
  ('TST02.01', 'TST02', '1.2', 'available'),
  ('TST02.02', 'TST02', '1.2', 'available'),
  ('TST03.01', 'TST03', '2.1', 'available'),
  ('TST04.01', 'TST04', '2.2', 'available'),
  ('TST05.01', 'TST05', '3.1', 'available'),
  ('TST05.02', 'TST05', '3.1', 'lost'),
  ('TST06.01', 'TST06', '3.2', 'available'),
  ('TST07.01', 'TST07', null, 'available');
