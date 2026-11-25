# Thought for the Day (retired), and how to build a daily display

Retired on 2026-11-24. From about August to October 2026 the site had a `/thought` page that showed the daily "Sai Inspires" thought. It was switched off in the v1 edits (October 2026) and its code was moved here, so the next daily-content feature doesn't have to start from scratch. `/thought` still redirects home so old bookmarks don't 404.

## What's in this folder

| File | What it was |
|---|---|
| [`importer-setup.md`](importer-setup.md) | Full setup guide for the importer, the dead ends already tried, and how it breaks |
| [`Code.gs`](Code.gs) | Google Apps Script importer: reads the daily email from Gmail, parses it, upserts one row into Supabase |
| [`thoughtForTheDay.ts`](thoughtForTheDay.ts) | Front-end read: newest row, with HTML entities decoded at read time (was `src/lib/`) |
| [`ThoughtPage.tsx`](ThoughtPage.tsx) | The page component, cut from `src/App.tsx` |

The table and its read policy are [`supabase/migrations/0003_thought_of_the_day.sql`](../../../supabase/migrations/0003_thought_of_the_day.sql) and [`20260918150000_decode_thought_of_the_day_entities.sql`](../../../supabase/migrations/20260918150000_decode_thought_of_the_day_entities.sql). **The table was left in the live database on purpose.** Dropping it would take a new migration against prod for no benefit, and it holds the imported history.

The last commit with the feature wired in is `42d146d` (`git show 42d146d:src/App.tsx`, look for `ThoughtPage`).

## The pattern, for any "something new every day" display

```
external source -> scheduled job (holds the write key) -> one Supabase table (public read, no client writes) -> small read function -> page/section
```

1. **Table:** one row per day, `date date primary key`. Turn RLS on with a `select` policy for `anon, authenticated` and **no** insert/update policy, so only a service-role job or the SQL Editor can write. Upsert on `date`, so a re-run is harmless.
2. **Job:** something on a daily schedule that fetches the content and upserts it. Keep the write key out of the repo and out of `.env`. Options:
   - **Apps Script** (what we used): easy if the source is an email in a Gmail inbox. It needs the *legacy* `service_role` JWT, because Supabase rejects `sb_secret_` keys from Apps Script's browser-like User-Agent, and **legacy keys are being deprecated at the end of 2026**. A new build shouldn't use this route as is.
   - **Edge Function + `pg_cron`**: the cleanest inside Supabase if the source is a fetchable URL or API.
   - **GitHub Actions on a cron**: keeps the job in this repo. Works with `sb_secret_` keys, and with IMAP for email sources.
   - **No job at all:** if the content is a fixed list (for example a compiled quotes list), seed a table once and pick the row with `day_of_year % count`. That gives no pipeline to break.
3. **Read:** `select ... order by date desc limit 1`. Decide up front whether future-dated rows show (time zones: the Sai Inspires email is dated India time) and render `null` as nothing, not an empty box.
4. **Fail loudly:** the job should throw rather than write blanks, and its failure alerts must reach a person. A dead pipeline is otherwise invisible, because the page keeps showing the last row.

## Lessons learned

- `sssmediacentre.org/sai-inspires` is rendered by JavaScript (a plain fetch returns placeholders), its archive subdomain has a broken TLS chain, and the Google Group is private. That's why the source was the email.
- Email HTML carries entities like `&rsquo;`. Decode them in the importer **and** at read time, so older rows still render right.
- Format a `YYYY-MM-DD` date with `new Date(y, m - 1, d)`, not `new Date(iso)`. The latter is UTC midnight and shows the previous day in Pacific time.

## If the Apps Script trigger is still running

Turning the page off didn't stop the importer, which lives in a Google account rather than this repo. It still writes a row a day that nothing reads, and once legacy keys are retired it will start failing and emailing that account. To stop it: script.google.com, signed in as the subscribed Gmail account → the "Sai Inspires importer" project → **Triggers** → delete the daily trigger.
