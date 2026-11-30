# Handoff / TODO — as of 2026-09-17

Tracked in git, like the rest of `planning_docs/` — visible to anyone who clones the repo,
not just local scratch notes. Replaces the previous version of this file, which described
the checkout bug as unresolved and book covers as blocked — both are done now.

## v1 edits (2026-10-15 to 2026-10-16) — live on `main`

- **Loan lifecycle** (migrations `20261016000000`, `...0100`, `...0200`, applied): available -> **reserved** (cart "Check Out", 5 days, unavailable to others) -> **checked_out** (patron taps Check Out on My Books after collecting) -> **returned** (patron taps Return, or staff Mark Returned; sits on the Return Shelf) -> **available** (staff mark Back on Shelf). An uncollected reservation is released after 5 days. Expiry is lazy (`release_expired_reservations()` runs on catalog load and before reserve/list calls); there is no scheduler. The waitlist is unchanged and still means "no copy available". Staff can Release a reservation; they do not mark pickups.
- Checkout shows a large dialog (title, category, copy ID) and the patron stays on the page; book detail refreshes afterwards.
- Site password gate removed; first-visit sign-in/sign-up popup instead (see `spec.md` §4).
- Help tab (`/help`): "How borrowing works" guide and FAQ with real answers; the "Report an Issue" button opens the library's Google Form (`ISSUE_FORM_URL` in `src/lib/help.ts`, set 2026-11-29).
- Thought for the Day **retired (2026-11-24)**. The page, `src/lib/thoughtForTheDay.ts` and the Apps Script importer moved to [`planning_docs/archive/thought-for-the-day/`](archive/thought-for-the-day/README.md), which also explains how to build any future daily display. `/thought` still redirects home. The table stays in the live database. The importer's Apps Script lives in an account we don't have; it writes with the *legacy* service_role key, so it stops on its own when Supabase retires legacy keys at the end of 2026 (the app, tests and CI all use `sb_` keys as of 2026-11-29). Its owner can delete the trigger to skip the failure emails.
- CI audit fixed: `brace-expansion`/`source-map-js` overridden; `braces` advisory GHSA-vfj7-8cjw-p6xm ignore since removed (no longer matches the audit).
- e2e now runs with one worker (two specs share one test patron).
- **Done:** each copy's `location` code (e.g. `3.1`) shows to patrons as **Section** in the reservation dialog and on My Books ("Category · Section 3.1 · Copy ID"). Front-end only: `location` was already readable by anon, so the catalog select in `src/lib/books.ts` now includes it and My Books looks codes up from the cached catalog instead of changing the loan RPCs.
- **Not needed (by design):** confirmation / expiry-reminder emails. The reservation dialog tells the patron no email is sent, My Books shows each reservation with its collect-by date, and staff use the Ready for Pickup list for waitlist follow-up, so no sending domain is required.
- **Not an issue:** dashboard counts. "Active holds" counts every copy with a live `reserved_until` (5-day reservations included), and a return sets `returned_at`, so returned copies drop out of "Active loans".
- **Open:** a patron can tap Return/Check Out without being at the center (honor system); auth emails now send from `sacsailibrary@gmail.com` (see Deploy readiness).

## What's actually done and live in production (through today)

Everything below is merged to `main` and its migrations pushed to Supabase (through
migration `0031`):

- **Sign-in codes instead of magic links.** A clicked link opens the session on whatever
  device opened the email, which breaks on the library's shared front-desk iPad if a patron
  checks email on their own phone. `src/lib/auth.ts`'s `verifySignInCode` now verifies a
  typed code via `supabase.auth.verifyOtp`; the Magic Link and Invite email templates were
  edited in the Supabase Dashboard to show `{{ .Token }}` (the link still works too, as a
  fallback for same-device use).
- **Staff "Ready for Pickup" list** (Returns & Holds page) replaces an earlier
  auto-email-on-return attempt that got stuck on Resend's sandbox-sender restriction
  (can't email real patrons without a verified domain — a $10/yr registrar purchase, not
  done yet). Staff now sees name/email/phone for anyone waitlisted on a book that's
  currently available (`staff_list_ready_waitlist()`, migration `0030`) and manually
  reaches out, then removes them from the list.
- **Live sync.** Catalog, book detail, and the staff Returns & Holds page previously only
  fetched once on mount — a checkout/return/hold from another browser or account was
  invisible until reload. `src/lib/librarySync.ts`'s `useLibrarySyncSubscription` now
  subscribes to Postgres changes on `copies`/`checkouts`/`waitlist` (migration
  `0031_realtime_sync.sql`, which also adds staff-only SELECT policies on `checkouts` and
  `waitlist` so Realtime can deliver those events to a staff client) and refetches.

- **Checkout**, fully working end-to-end. Two separate bugs were found and fixed: the cart
  drawer wasn't closing before showing the profile/login form (PR #23), and the
  incomplete-profile prompt itself rendered in normal document flow instead of as an
  overlay, so it could land off-screen depending on scroll position — now a dismissible
  fixed-overlay modal (patrons can close it and keep browsing; checkout just stays blocked
  until the profile is complete).
- **Returns**, fully working. `staff_return_book()` had a real SQL bug (`42702` ambiguous
  column — `RETURNS TABLE` implicitly declares `full_label` as a PL/pgSQL variable, colliding
  with the table column of the same name in the function's own `WHERE` clauses) that made
  every "Mark Returned" click fail silently since the function was introduced. Fixed in
  migration `0025`.
- **Book cover art**, live catalog-wide (not just the detail page) — Google Books API first,
  Open Library as a free/keyless fallback for titles Google doesn't have, gated by
  `IntersectionObserver` so a 100+ book grid doesn't fire every request at once, deduped
  against React StrictMode double-mounting, and careful to not permanently cache a transient
  `429`/`5xx` failure as "confirmed no cover" (that bug caused "some books stopped loading"
  after a scroll burst — fixed). Neither source indexes most of this catalog's niche
  religious-publication titles, so the 📖 placeholder is still the common case — that's a
  data-availability limit, not a bug.
- **Waitlist** — "Join Waitlist" on a book's detail page once every copy is checked out,
  reusing the signed-in patron's existing profile rather than a new form.
- **Book title editing** — `update_book()` originally excluded `title` on purpose; that
  turned out to be annoying in practice, so it's editable from Manage Books now (migration
  `0023`).
- Staff `Returns & Holds` page actually loads (`staff_list_checkouts()` had its own
  structurally different bug — a `timestamp`/`timestamptz` type mismatch causing every call
  to 400 since it was introduced — fixed in migration `0021`; patron name concatenation was
  also missing a space, migration `0022`).
- Cart hold duration back down to 5 minutes (was bumped to 30, turned out too long).
- Multiple UI/legibility passes: nav active-tab highlighting, a "Staff" top-nav tab, catalog
  grid sizing and divider rendering, several rounds of font-size floors, Thought for the Day
  unicode entity decoding, and more — see `CHANGELOG.md` under `[Unreleased]` for the full,
  precise list; this file only summarizes.
- BMAD Method tooling trimmed and tracked in git — only the 4 skills the repo's own review
  instructions actually call (`bmad-code-review`, `bmad-testarch-test-review`,
  `bmad-testarch-nfr`, `bmad-help`), not the full ~40-skill install, so those instructions
  actually work wherever the review runs instead of only on one machine.

## Blocked items (need something from you before I can proceed)

- ~~**Reviews & Volunteer Google Forms**~~ — done: PR #30 merged; `REVIEW_FORM_URL` and
  `VOLUNTEER_FORM_URL` are set. `ISSUE_FORM_URL` (Help page "Report an Issue") set
  2026-11-29 too.
- **7 books still missing `author`, `tags`, and/or `published_by`** (data entry, not code) —
  `GV01.01-E` (Gita Vahini, no author), `GSK01` (Glory of Sri Krishna, no author), `PH01`
  (Purifying the Heart, no author, no publisher), `TH01` (Transformation of the Heart, no
  tags), `TMF01` (To My Father, no tags), `US01` (Uniqueness of Swami and His Teachings, no
  author, no tags, no publisher), `TS01` (Teachings of Sri Satya Sai Baba, no publisher).
  Doesn't break anything — these fields just render as blank/missing on the book detail page
  and don't feed the Similar Titles heuristic for these specific books (see `spec.md`) — but
  worth filling in when there's time. `GV01.01-E`'s book_code also still has the leftover
  `.NN-E`-style suffix from the same data-entry pattern that caused the Dharma/Upanishad
  Vahini duplicate-book bug (fixed 2026-09-17) — cosmetic only here since there's no
  duplicate sibling to merge, but worth renaming to `GV01` for consistency if anyone's
  touching this book's data anyway.

## Deploy readiness — still not launch-ready even though features are close to MVP

- Hosting: Netlify (`sss-library.netlify.app`) builds `main` and a deploy preview per PR
  through its GitHub integration; `public/_redirects` handles SPA routes.
- Auth emails: Supabase custom SMTP now sends as "SSS Library" <sacsailibrary@gmail.com>
  via `smtp.gmail.com:587` with an app password on that account (set 2026-11-29). A test
  code landed in the Gmail inbox (Primary), not spam. Gmail caps this at ~500 emails/day;
  a domain mailer (Resend/Brevo + SPF/DKIM on a domain we control) is the upgrade path if
  that's ever hit or other providers start filtering.
- Confirm (admin-side, not code): category data cleanup done. `staff` table reviewed
  2026-11-29 (check the live table, not this file, for who's listed).

## Open, not urgent

- `staff_analytics()`/`record_page_view()` (dormant, no UI) and `staff_dashboard_stats()`/
  `staff_dashboard_extra()` (live, has UI) are two separate, overlapping analytics systems.
  Worth reconciling into one eventually — real product call, not a bug, no rush.
- ~~A staff member force-releasing a patron's cart hold doesn't update that patron's own
  browser~~ — fixed via a private Realtime broadcast channel (migration
  `0026_realtime_hold_release_notification.sql`, `src/lib/holdReleaseNotifications.ts`).
