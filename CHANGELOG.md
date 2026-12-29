# Changelog

All notable changes to this project are documented here. Format follows [Keep a Changelog](https://keepachangelog.com/en/1.0.0/); versioning follows [Semantic Versioning](https://semver.org/) (`MAJOR.MINOR.PATCH`, tracked in `package.json`):

- **MAJOR** — breaking change (something that worked before no longer does).
- **MINOR** — new feature, backwards compatible.
- **PATCH** — bug fix, no new feature.
- Version stays under `0.x.x` until there's a real, working first release — see [semver.org, point 4](https://semver.org/#spec-item-4).

## How to use this file

Every PR adds a line under `[Unreleased]`, in the right section (`Added` / `Changed` / `Fixed` / `Removed`). This is required, not optional: `.github/workflows/changelog.yml` fails any PR into `main` that doesn't touch this file — but the entry itself doesn't need to be a full writeup. A short, plain-language line is enough for most changes ("Fixed catalog sort order"); only add more detail when the *why* isn't obvious from the line alone (a non-obvious tradeoff, a workaround, something a reader would otherwise wonder about). Use judgment — terse by default.

When a set of changes is ready to be called a release: bump `version` in `package.json` following the rules above, rename `[Unreleased]` below to the new version number + today's date, and start a fresh empty `[Unreleased]` section above it.

## [Unreleased]

_Cleanup after the test database (2026-12-29)_

### Changed
- Dependabot PRs no longer need a changelog line.
- `AGENTS.md` covers the local test database, working in Pane, and the rules agents must follow: live database changes, merging, secrets and reviews.
- Conductor workspaces no longer get a stray second copy of the BMAD files.
- The checklist in `project-instructions/README.md` matches what's built: hours, address, main site link, patron returns and category cleanup are marked done.

### Removed
- The four BMAD review skills and `_bmad/`, which nothing used. The test hook (`tea-enforce`) stays.
- The accounts and loans that old test runs left in the live library. Staff dashboard counts now show real activity only.

### Fixed
- The live database and the migrations match again. Drops two staff read policies and a leftover function that nothing used, and records the stricter `staff` permissions live already had.

_Secret scanning (2026-12-29)_

### Added
- gitleaks checks every PR for committed keys and passwords, and the whole history once a week (`.github/workflows/secret-scan.yml`). To also block them before you commit, run `pre-commit install` once: see `project-instructions/GIT_WORKFLOW.md`.

_Throwaway test database (2026-12-29)_

### Added
- `supabase/migrations/0000` creates the original `books` and `copies` tables, so the migrations can rebuild the whole database from empty. Changes nothing on live, where both tables already exist. If Supabase's GitHub link doesn't record it when this merges, run `supabase migration repair --status applied 0000 --remote` before the next `supabase db push`.
- `pnpm test:db` tests the access rules as a signed-out visitor, a patron, another patron and staff. Runs in the `e2e` check.

### Fixed
- The signup e2e test clicked a button that disappears once the profile saves, so it failed on slower machines.

### Changed
- The e2e tests now run against a throwaway local Supabase with made-up books (`pnpm db:start`), and refuse to run against anything else. They used to borrow real books and create accounts in the live library. CI needs no secrets for them any more, so they also run on Dependabot PRs. See `tests/README.md`.

_Planning docs (2026-12-29)_

### Changed
- `planning_docs/todo.md` now lists open items only. Known bugs moved to `bugs.md`, and finished work to a short `history.md`.

_Stale availability (2026-12-29)_

### Fixed
- A returned book could keep showing "On Loan" for up to five minutes, even after reloading. The site now re-checks availability on every page load and whenever you come back to the tab.
- The checkout and staff-return e2e tests now put their books back when they finish, pass or fail. The checkout test used to leave a real book on loan after every PR.

_Dev server and dependency security (2026-12-29)_

### Changed
- `pnpm dev` now runs on port **8457** (was 8443, which clashes with other software) and only accepts connections from your own computer. Use `pnpm dev --host` to open it from a phone. Figma Make still gets a network-visible server. If your `tests/.env` sets `BASE_URL=http://localhost:8443`, delete that line.

### Fixed
- Dependency advisories that were failing the CI audit: vite 8.3.3 -> 8.3.7 (critical: remote code execution through a network-exposed dev server), react-router-dom 7.18.2 -> 7.18.8, `@seontechnologies/playwright-utils` 4.4.0 -> 4.7.0 (brings patched papaparse), and overrides for `unzipper` and `uuid`. Supersedes Dependabot PR #66.
- The "Join Waitlist" e2e test no longer fails when nothing in the library happens to be on loan.

_Auth email sender (2026-11-29)_

### Changed
- Sign-in codes now send from the library's own Gmail (`sacsailibrary@gmail.com`, "SSS Library") instead of a personal account, and arrive in the inbox rather than spam. Supabase dashboard change only; docs updated.

_Report an Issue form (2026-11-29)_

### Added
- Help page "Report an Issue" button now opens a real Google Form (name, email or phone, what's wrong), set up like the Volunteer and Reviews forms.

_Section display and housekeeping (2026-11-24)_

### Added
- Section (e.g. `Section: 3.1`, from the copy's location code) now shows in the reservation dialog and on My Books, next to category and copy ID. Front-end only: read from `copies.location`, no migration.

### Changed
- Manage Books calls a copy's location field **Section** to match what patrons now see.
- Docs: `AGENTS.md`, `tests/README.md` and a `global-setup.ts` comment no longer describe e2e session minting as unimplemented.

### Fixed
- Bumped vite 8.3.0 -> 8.3.3 (dev dependency) for high-severity advisory GHSA-587h-7wmj-h5pm, which was failing the CI dependency audit. Supersedes Dependabot PR #61.

### Removed
- Thought for the Day retired. The page component, `src/lib/thoughtForTheDay.ts` and the Apps Script importer (`tools/thought-of-the-day/`) moved to `planning_docs/archive/thought-for-the-day/`, with a write-up on how to build a future daily display. `/thought` still redirects home. The `thought_of_the_day` table is left in the database (no migration).
- `pnpm.auditConfig` ignore for the `braces` advisory (GHSA-vfj7-8cjw-p6xm): it no longer matches anything in `pnpm audit`.

_v1 edits (2026-10-15 to 2026-10-16)_

### Added
- Two-step loans. "Check Out" in the cart **reserves** a book for 5 days (unavailable to others); after collecting it the patron taps **Check Out** on My Books to borrow it. A reservation not checked out within 5 days is released back to the catalog. Migrations `20261016000000`, `20261016000100`, `20261016000200`.
- Patrons can tap **Return** on My Books; the book goes to a new **Return Shelf** on the staff Returns & Holds page, and staff mark it **Back on Shelf** to make it available again.
- Help tab (separate from Community) with a "How borrowing works" guide, a FAQ, and a "Report an Issue" button that shows "coming soon" until `ISSUE_FORM_URL` in `src/lib/help.ts` is set.
- Sign-in / sign-up popup on a patron's first visit of a session; closing it just leaves them browsing as a guest.
- Checkout shows a large dialog with each book's title, category and copy ID, and the patron stays on the page.
- Ladies Wing Book Club notice (reading Prema Vahini in parallel with the Adult Study Circle; meeting timings TBD) and WhatsApp join link, shown as static text on the Community page and home page Upcoming Events — not a real `BOOK_CLUBS`/`EVENTS` entry, since those still have no backend (see TODOs in `src/lib/bookClub.ts` and `src/lib/events.ts`).

### Changed
- Removed the quotation marks around the Community page's Volunteer and Reviews intro lines (wording unchanged).
- Staff Returns & Holds: "Active Holds" is now "Reserved: Awaiting Collection" (staff can Release). Staff **Mark Returned** now sends a book to the Return Shelf instead of straight back to available.
- Patrons can no longer create a loan directly: `checkout_book` now just reserves, and the loan starts when the patron checks out their reservation.
- Manage Books won't edit a copy that is reserved, checked out or on the return shelf (it used to flip such copies to available).
- Corrected the meeting room name to "Sai Dhyan Room" (was "Shradda Room"), and the checkout dialog, cart, My Books reservations and Help page now tell patrons to collect and return books in the Sai Dhyan Room.
- e2e tests run one at a time locally (CI already did); two specs share one test patron and raced each other. The staff lifecycle test also re-opens the staff page after its API check-out instead of waiting on live sync, which made it timing-dependent.

### Removed
- Thought for the Day page and its nav link, switched off for now: `/thought` redirects home. The page component, importer and `thought_of_the_day` table are left in place so it can be turned back on.
- The shared site password screen — the site opens straight to the catalog. (The password also lives in git history; rotate it if it's reused anywhere.)

### Fixed
- Book detail page kept showing pre-checkout availability until the patron navigated away; it now refreshes after checkout.
- Thought for the Day still showed raw entities like `&rsquo;` for existing rows; entities are now decoded when the thought is loaded, so it's correct whatever is in the table.
- CI `verify` (dependency audit) was failing on newly published advisories, blocking every PR. All are in dev-only test tooling (`@seontechnologies/playwright-utils`), not shipped code. Pinned patched `brace-expansion` and `source-map-js` via `pnpm.overrides`. `braces` (GHSA-vfj7-8cjw-p6xm) had no patched version yet, so that one advisory was ignored in `pnpm.auditConfig.ignoreGhsas` (removed again on 2026-11-24, above).

### Removed
- The Community page's "Upcoming Events" list was 4 made-up Figma placeholder events (Summer Reading Circle, Children's Story Hour, etc.) that looked real but weren't — events scope was never actually decided (see `project-instructions/README.md`'s "Events scope" open decision). Emptied it out to the same honest "check back later" stub already used for Book Clubs, rather than keep showing fake events as if they were real.
- The "top 4 categories" pill row under the homepage search box — cluttered and redundant with the catalog's own category filter.
- The Catalog page's top-bar "Filters" toggle button (and the duplicate Category/Availability/Year row it expanded) — every filter it controlled already lives in the sidebar, so it was a second, redundant way to set the same filters.

### Fixed
- Make the navigation, catalog, book detail, Community page, and home search usable on narrow screens; catalog keyword matching is now case-insensitive and filter controls have accessible names.
- Update Vite and vulnerable transitive development packages; CI now checks for high-severity dependency advisories.
- Close an anonymous reservation denial-of-service path, direct checkout-row inserts, and an unused unrestricted page-view write endpoint; account deletion now handles waitlist and visit rows without foreign-key failures (migration pending application to the database).
- Restore the Supabase CLI config's auth settings to `[auth]` instead of accidentally nesting them under the `auth-email` function.
- Standalone builds now use the library's real page title and description instead of the Figma Make fallback; the home search field has an accessible name, and the Community contact section links to the center website.
- The Profile/onboarding form's Email/First Name/Last Name/Phone Number fields had a `<label>` sitting next to its `<input>` with no `htmlFor`/`id` pairing between them — the inputs had no accessible name at all (screen readers can't tell what they're for, and this is exactly what surfaced the bug: an e2e test's `getByRole('textbox', { name: 'First Name' })` correctly found nothing). Added the missing `id`/`htmlFor` pairs.
- Clicking "Settings" or "My Books" in the top nav while viewing a book's detail page did nothing — those buttons navigate to a real route, but the detail overlay only checks its own `viewingBook` state to decide what to render, so it kept covering the page underneath. Both handlers now clear `viewingBook` before navigating, matching what the main nav links (Home/Catalog/etc.) already did.
- Top-right nav "My Books" button had less horizontal padding than the adjacent "Settings"/"Cart" buttons, making it visibly narrower — matched its padding to the other two.
- Thought for the Day text showed raw HTML entities (e.g. `&ldquo;`, `&rsquo;`) instead of curly quotes/dashes — the Apps Script importer's `decodeEntities()` only handled a handful of entities and missed the ones the Sai Inspires email actually uses. Only fixes rows imported from now on; existing rows in `thought_of_the_day` still have the raw entities baked in.
- Clicking "Check Out" did nothing when the signed-in patron didn't have a complete profile (or wasn't signed in at all) — `ProfilePage`/`LoginModal` were shown, but the cart drawer (a full-screen fixed overlay) was left open on top of them, rendering the form invisible behind it. Both paths now close the cart first.
- The incomplete-profile prompt at checkout rendered in normal document flow instead of as an overlay, so it could land off-screen below the fold (or at the bottom of the page) depending on scroll position — looked identical to checkout silently doing nothing. It's now a dismissible fixed-overlay modal, so patrons can close it and keep browsing without completing their profile; checkout just stays blocked until they do. Confirmed working end-to-end after this change.
- The top nav's active-tab highlight defaulted to "Home" for any route not in the 5 main tabs (e.g. `/account`), so Home stayed lit up while viewing Profile/Settings pages.
- `staff_list_checkouts()` 400'd on every call since it was introduced in migration `0018` — it declared `checked_out_at` as `timestamptz` but the column is a plain `timestamp`, and Postgres's stricter type-checking for `RETURN QUERY` in PL/pgSQL functions rejected the mismatch outright. The Returns & Holds staff page could never load open checkouts as a result (migration `0021`). Its `patron_name` was also missing the space between first and last name (migration `0022`).
- Site-wide sweep of tiny text: any inline `fontSize` under 12px (mono section eyebrows, book-detail "Publication Details"/"Keywords" labels, catalog availability counts, nav numerals, etc.) was raised to at least 12px, with a few directly-adjacent sizes nudged up too so the hierarchy still reads cleanly rather than everything collapsing to one size.
- 12px still read as too small once seen in place (section eyebrows, body paragraphs on the Community page, book-detail labels) — raised the floor from the previous pass to 14px across the board. Left the 18px circular cart-count badge at 12px since 14px would start clipping double-digit counts.
- "Mark Returned" on the staff Returns & Holds page has never worked — `staff_return_book()` declares `RETURNS TABLE(checkout_id uuid, full_label text, returned_at timestamptz)`, and in PL/pgSQL every `RETURNS TABLE` column name becomes an implicit variable in scope for the whole function body. Its two `UPDATE` statements referenced bare `full_label` in their `WHERE` clauses, which Postgres couldn't resolve between that implicit output variable and the actual `checkouts.full_label`/`copies.full_label` table columns — every call failed with `42702 column reference "full_label" is ambiguous`. Fixed by qualifying the table references explicitly (migration `0025`).
- Catalog card grid divider lines rendered inconsistently between rows — the grid used a 1px `gap` over a solid background color to fake borders, which subpixel-rounds away on some rows depending on card width. Replaced with explicit `border-right`/`border-bottom` on each card so the lines always show.
- Book covers that hit a transient failure (a `429` rate limit or `5xx` from Google Books/Open Library, e.g. during a fast scroll through the catalog) got cached in `localStorage` as "no cover" exactly like a confirmed empty result — permanently marking that book coverless even though a retry moments later would have worked. Transient failures now propagate without writing a negative cache entry, so the next page load retries them instead of being stuck. Existing browsers that already hit this before the fix still have those false negatives cached — clearing `localStorage` (or just the `bookCover:` prefixed keys) picks them back up.

### Changed
- Catalog data cleanup: 2 pairs of accidentally-duplicated books merged (Bhagavatha Vahini `BV01`/`BV02`, Bhagwan Sri Sathya Sai Baba - The Eternal Educator `BSEE01`/`BSSSB01` — same underlying data-entry bug as the Dharma/Upanishad Vahini split, just without the language-suffix naming tell); category typo-duplicates consolidated ("Books by N Kasturi"/"Books By N Kasturi"/"Books by N. Kasuri" → "Books by N.Kasturi", "Experiences by Western Devotees" → "Experiences of Western Devotees", "Other Compilations of Discourses" → "Others Compilations of Discourses"); publisher typo-duplicates consolidated to "Sri Sathya Sai Baba Books and Publications Trust" (was split across 4 spellings). Remaining gaps (7 books missing author/tags/publisher) tracked in `planning_docs/todo.md` rather than fixed blind.
- Home page: "Recommended Books" now shows the actual top 3 most checked-out books over a rolling 7-day window (`home_top_checked_out_books()` RPC, migrations `0027`/`0028`, public/not staff-gated since the home page is visible to guests) instead of just the first 3 books in the catalog. Dropped the hardcoded "July 2026" label alongside it — the list is real and live now, not a manually curated monthly pick.
- Home page hero: removed the small "SAI LIBRARY" eyebrow label sitting directly above the large "Sai Library" heading — redundant, said the same thing twice.
- Home page "Hours" strip actually wired to `WEEKLY_TIMINGS` (`src/lib/siteInfo.ts`) for the first time — was previously fake Mon–Thu/Fri–Sat/Sunday library-hours placeholder data. Now shows real timings: daily Aarthi (four times: 6–7 AM, 12–1 PM, 6:30–7:30 PM, 8:30–9 PM), Thursday Bhajans (7:30–9 PM), and Sunday Sai Center (1–6 PM).
- Quote rotation on the home page banner sped up from hourly to every 15 minutes (aligned to :00/:15/:30/:45, not just 15 minutes after page load).
- Community page Volunteer section: combined "Shelving & Collection Care" and "General Maintenance & Events" into one "General Maintenance" role (they overlapped) and removed "Children's Programme Assistant," "Digital Catalogue Project," and "Community Outreach" (not currently active volunteer needs). Added a third "More Roles Coming Soon" placeholder card in the freed-up slot.
- "View Submissions" links on the staff Reviews and Volunteers pages were small plain text (13px) — matched them to the same solid-button style used for "Open Form" elsewhere on the site.
- Renamed `ME/` to `planning_docs/` — clearer name for what it actually is (spec, future-features, planning notes), and it's tracked in git, not personal scratch. Updated every reference across the repo (source comments, migration comments, the files' own cross-references) to match.
- Docs cleanup: `project-instructions/README.md`'s task checklist described checkout, staff returns, and book covers as unbuilt (all shipped since it was written) and pointed at a `STAFF` array/`CATEGORIES` hardcoding that no longer exist; `tests/README.md` referenced `bmad-testarch-framework` as the source for the tea knowledge base and called it gitignored — that skill was dropped in the BMAD trim-down (only the 4 skills this repo's review tooling calls are tracked now, and they're tracked, not gitignored) — repointed to the two kept skills that actually still carry that knowledge base; `README.md`'s setup guide didn't mention the (optional) `VITE_GOOGLE_BOOKS_API_KEY` `.env` var; `ME/todo.md` fully rewritten, previously described the checkout bug as unresolved and book covers as blocked.
- Renamed the top-right nav "Holds" button to "My Books" — it opens the account page showing all of a patron's checkouts and holds, not just holds, so the old label undersold what's there.
- Catalog grid capped at 5 cards wide instead of auto-filling to 7 on wide screens (raised the card min-width from 260px to 360px) — cards were cramped on large monitors, so bumped up the cover, title, author, summary, and button text sizes to match the bigger cards.
- Catalog sidebar filter placeholders ("e.g. Tolstoy, Karenina…" / "e.g. memory, love…") were leftover Figma placeholder text unrelated to this library's catalog — updated to "e.g. Sathya Sai, Kasturi…" and "e.g. love, service…".
- Homepage "Thought for the Day" quote banner used a responsive font size that grew up to 32px on wide screens — fixed it to a constant 16px, matching the catalog book title size.
- UI legibility pass: bumped several small header/nav/caption font sizes (nav labels, "Thought for the Day" page caption and date) that were hard to read up close, fixed the "Est. 1923" header tag to the correct year, renamed the "Daily Thought" nav link to "Thought for the Day" to match the page, and swapped the homepage quote banner's orange background for the dark brown used elsewhere (the light cream/peach text on orange had weak contrast).
- Second legibility pass, still too small in places: catalog book cards, sidebar filters, the Staff hub tiles, and the book-title search picker (used on Manage Books) all had text in the 8-13px range — bumped those up across the board. On the "Thought for the Day" page, bumped the passage/intro/attribution text sizes and de-italicized the closing quote block (a full paragraph in italics at that size was hard to read) in favor of the display font with quote marks instead.
- De-italicized the homepage's rotating Sai quote banner and let it use the section's full width instead of capping at 680px (it was going italic + narrow, leaving most of the dark band empty).
- Removed the duplicate "Staff" entry from the Settings dropdown — Staff already has its own top nav tab, so having it in both places was redundant. Renamed the top-nav-adjacent "Dashboard" tab to fold into the Staff hub as a regular tile (like Manage Books, Returns & Holds, etc.) instead of living as its own top nav item, and relabeled it "Metrics" to describe what it actually shows.
- Staff nav restructured into a hub: the account menu's separate Manage Books / Returns & Holds / Dashboard / Manage Staff buttons are now one "Staff" entry leading to `/staff`, a page showing every staff page as a clickable box. Each staff page now has a "← Staff Menu" link back to that hub, distinct from the site's real Home link — done to stop the account menu from growing one item per staff page as more get added.
- Added a "Staff" tab to the top nav itself (next to Community/Dashboard), staff-only, alongside the existing account-menu entry.
- Cart hold duration shortened from 30 minutes back down to 5 (migration `0020`) — 30 (`0012`) was longer than patrons need.
- Book titles are now editable from the staff Manage Books page — `title` was originally excluded from `update_book()` as a deliberate choice, but that turned out to be annoying in practice (migration `0023`).
- Tracked a trimmed-down BMAD Method install (`_bmad/`, `.claude/skills/bmad-*`) in git instead of leaving it entirely gitignored — the repo's PR review instructions call `bmad-code-review`, `bmad-testarch-test-review`, and `bmad-testarch-nfr` (plus `bmad-help`), but those only existed as a local, untracked install, so any review running outside that one machine silently couldn't use them. Kept just those 4 skills and the shared config/scripts they read (~2.6MB), dropped the other ~34 installed skills and stale installer manifests; personal-scope config (`*.user.toml`) stays untracked.

### Added
- A patron's cart now updates live when staff force-release their hold from the Returns & Holds page — previously the patron's own browser had no way to find out (cart is pure client-side state with no server sync), so it kept showing a book they no longer actually had reserved until they tried checkout (which then correctly failed) or reloaded. Uses Supabase Realtime "Broadcast from Database" on a private, per-patron channel (migration `0026`) rather than a plain `postgres_changes` subscription on `copies` — deliberately avoids relying on Realtime respecting the column-level `REVOKE` on `reserved_by`/`reserved_until` (added in migration `0001` specifically so patrons can't see who else has what on hold), which is genuinely unclear from Supabase's docs. The broadcast payload only ever contains the released book's label, and Realtime Authorization (an RLS policy on `realtime.messages`, scoped by `realtime.topic()` against `auth.uid()`) means a patron can only subscribe to their own channel.
- Wired up the Community page's Volunteer and Reviews & Feedback sections to the real Google Forms — `VOLUNTEER_FORM_URL`/`REVIEW_FORM_URL` are now set, so visitors get an "Open Form ↗" button that hands off to Google Forms (which drops responses straight into a linked Sheet) instead of the old "coming soon" placeholder.
- New staff Volunteers page (`/staff/volunteers`, added to the Staff hub) linking to the volunteer response spreadsheet, so staff can follow up with interested volunteers. Currently just the link plus a "more to come" note.
- Staff Reviews page now links directly to the Reviews & Feedback response spreadsheet at the top, instead of just mentioning it needs to be checked.
- P0 critical-path Playwright specs (`tests/e2e/signup.spec.ts`, `login.spec.ts`, `checkout.spec.ts`, `staff-return.spec.ts`, `permission-boundaries.spec.ts`) covering the flows that broke silently this week (checkout, `staff_return_book`) plus a staff-only-RPC security test. Closes the auth-session gap noted when the Playwright framework first landed: `manageAuthToken` now mints a real session server-side via the Supabase admin API (`generateLink` + `verifyOtp`) instead of throwing — see `tests/support/mint-session.ts` and `tests/README.md`'s new "Auth" section for the `tests/.env` vars and `pnpm test:e2e:seed` setup this needs. Wired into CI (`.github/workflows/e2e.yml`) on every PR into `main`, uploading the Playwright report on failure. `manageAuthToken`'s cached-session reuse also didn't check that the cached `storage-state.json` was written for the *current* origin — a file left over from a run against a different port loaded as signed-out with no visible error explaining why. Now validates the cached origin matches before reusing it.
- Waitlist feature: a "Join Waitlist" button on the book detail page, shown once a book has zero available copies (`waitlist` table + `join_waitlist`/`leave_waitlist`/`is_on_waitlist` RPCs, migration `0024_waitlist.sql`). Reuses the signed-in patron's existing profile (name/phone/email) rather than a new form — same login/complete-profile gating as adding to cart. `join_waitlist` reads that profile server-side rather than trusting client-supplied values, following the reserve_copy/checkout_book security-definer pattern.
- Book cover art (`src/lib/bookCovers.ts`), enabled everywhere a `BookCover` renders — catalog grid, cart, detail page hero, recommendations, home page — not just the detail page. Two sources tried in order: Google Books API (requires `VITE_GOOGLE_BOOKS_API_KEY` in `.env` — anonymous/keyless requests return `429`/quota-exhausted unconditionally, confirmed against the live endpoint), then Open Library's free/keyless covers API as a fallback for titles Google doesn't have. Neither source indexes most of this catalog's niche religious-publication titles, so the 📖 placeholder is still the common case. Fetches are gated by `IntersectionObserver` (only fire once a card scrolls into view, so a 100+ book grid doesn't fire every request on page load) and deduped by an in-flight-request map (without which React StrictMode's mount→cleanup→mount in dev, or the same book rendered in two places at once, each fire their own real network request). Cached in-memory + localStorage per title/author so a book is only ever fetched once per browser.
- Per-book and library reviews, staff-curated (`reviews` table, migration `0019_book_reviews.sql`; `add_review`/`delete_review` RPCs; new `/staff/reviews` page). One table for both: a review with a `book_code` shows up on that book's detail page under "Reader Reviews"; one without shows up in the Community tab under "§ 04 What People Are Saying" (most recent 15, horizontally scrollable — not an auto-advancing carousel, so a visitor reads at their own pace). Source is still the external Reviews & Feedback Google Form — staff reads the spreadsheet and types in the ones worth publishing; decided against a Google Sheets API integration for this to avoid new external credentials, revisit if manual entry becomes a bottleneck. Form setup instructions (`src/lib/reviews.ts`) updated to describe a Category dropdown (Book Review / Library Review) with Forms' branching so a Book Title field only shows for Book Review.
- Staff "Manage Books" page (`/staff/books`, in the account menu) — combines Add and Edit into one page (Add on top, Edit below) rather than two separate nav items. Add has two modes: "add a copy of an existing book" (search by title, pick it, just enter a location — inserts one `copies` row) and "add a brand new book" (full form, live-suggests a `book_code` and steers toward "add a copy" instead if a similar title already exists). Edit lets staff change every book field except `title`, plus each copy's `location`/`status` — a `checked_out` copy can't be edited here, matching the existing "process a return first" rule enforced server-side by `update_copy`. Pure UI on the already-existing `add_book`/`add_copy`/`update_book`/`update_copy` RPCs (`0015`) — no new migration.

### Fixed
- **Restored `page_views` and two live functions built on it (`record_page_view`, `staff_analytics`) that migration `0014` wrongly dropped.** That migration assumed `page_views` was dead because no client TypeScript code wrote to it — it missed that these two Postgres functions, never captured in any migration, depended on it. Both are dormant (not called from any UI yet) but were broken outright by the drop.
- **Re-created `staff_list_reservations`, `staff_list_checkouts`, `staff_release_reservation`, `staff_return_book` (`0009`), and `staff_dashboard_stats` (`0010`), which were missing live despite being recorded as applied and already called by `src/lib/checkouts.ts`.** Someone had dropped or never fully applied these outside of git — the just-merged Returns & Holds and Dashboard staff pages depend on them and were broken in production. New migration `0018_restore_page_views_and_staff_rpcs.sql` restores everything above verbatim from the original migrations/live definitions; nothing was redesigned. Also documented (unbroken, just previously uncaptured): the `sync_profile_email` trigger that keeps `profiles.email` in sync when a patron changes their auth email.
- `auth-email`/`delete-account` Edge Functions were pinned to a single exact `APP_ORIGIN` for CORS (and, for `auth-email`, the magic link's redirect target too) — any dev environment running on a different origin, such as a Conductor workspace (each gets its own `$CONDUCTOR_PORT`) or plain `pnpm dev` on a non-default port, had every sign-up/login/delete-account request silently blocked by the browser before it reached app code, surfacing only as a bare "Load failed"/"Failed to fetch" with no real error message. Both functions now also accept any `localhost`/`127.0.0.1` origin regardless of port, and use the actual requesting origin (once allowed) for the CORS header and redirect target instead of the fixed one.

### Added
- Staff "Manage Staff" page (`/staff/manage`, in the account menu), plus `list_staff`/`add_staff`/`remove_staff` RPCs (`supabase/migrations/0017_staff_self_service_management.sql`) and TypeScript wrappers in `src/lib/staff.ts`. Any staff member can now add or remove other staff directly from the site instead of requiring Supabase dashboard access — a deliberate tradeoff (previously only the project owner could grant staff via the Table Editor). Two guardrails: a staff member can't remove their own access, and the last remaining staff member can't be removed, so the library can't lock itself out of its own staff system.
- Staff Dashboard page (`/staff/dashboard`), gated on `is_staff()` same as `/account` is gated on `currentPatron`, with a nav link that only staff see. Renders the existing `staff_dashboard_stats()` data (30-day traffic as a plain-div bar chart, top/bottom 10 books) plus a new RPC, `staff_dashboard_extra()` (`supabase/migrations/0016_staff_dashboard_extra_stats.sql`), covering avg checkout length, category breakdown, active holds count, unique-patron count, a "might want to follow up" list of loans open >30 days, and books never checked out. Everything is framed informationally — this library is honor-system, no fines or due dates. **Needs `supabase db push` after merge** for the new migration to take effect.
- Staff "Returns & Holds" page (`/staff/returns`), gated on `is_staff()`: a table of open checkouts with a "Mark Returned" button per row, and a table of active holds with a "Release Hold" button per row. Pure UI on top of the already-working `fetchStaffCheckouts`/`staffReturnBook`/`fetchStaffReservations`/`staffForceReleaseReservation` functions — no new migration. Nav entry only shows for signed-in staff.
- Staff book-management RPCs (`supabase/migrations/0015_staff_book_management_rpcs.sql`): `add_book`, `add_copy`, `update_book`, `update_copy`, plus TypeScript wrappers in `src/lib/books.ts`. Follows the existing security-definer-function pattern (`checkout_book`, `reserve_copy`, `return_book`) rather than adding raw insert/update RLS policies on `books`/`copies` — keeps their public-read-only RLS posture untouched. No UI yet; this is the shared backend the "Add a Book" and "Edit a Book" staff pages will build on. Two things enforced server-side: `update_copy` refuses to change a `checked_out` copy's status (must go through a return first), and retiring a copy (`lost`/`damaged`/`withdrawn`) clears any active hold on it.

### Changed
- Homepage quote banner now rotates through Swami's quotes on reading (one per day) instead of a single generic library quote. This is separate from the "Daily Thought" page/feature.
- Quote banner now rotates hourly on the hour (was daily): added the missing quotes so `SWAMI_QUOTES` has 15 instead of 9, and switched the rotation to an hours-since-epoch index with a timer that re-renders right at each hour boundary.

### Removed
- Dropped `staff_dashboard()`, `staff_inventory()`, and the `page_views` table — a superseded, never-wired-up staff dashboard attempt. `page_views` was never created by any migration in the first place (drifted onto production directly, like the old `staff` schema did) and nothing in the app ever wrote to it, so its stats could never reflect real traffic. `staff_dashboard_stats()` is the real version (built on `checkouts`, not `page_views`) and is kept — it just has no UI page yet.

### Fixed
- Reconciled `supabase/migrations/0002_staff_role_and_returns.sql` with reality: the live `staff` table and `is_staff()` had been changed directly against production at some point (not via a migration) to key staff membership off `email` instead of `user_id`. A fresh database built from the old migrations would have shipped a broken `is_staff()`. New migration `0013_reconcile_staff_email_schema.sql` brings the file history in line with what's actually live; it's a no-op against a database that's already drifted this way. Also surfaced, not fixed: production `staff` currently has no `select` policy at all (even staff can't read the table via the client), stricter than 0002 intended — left as an open decision.
- Fixed the checkout cart refactor so the typed cart state, reservation/release calls, and checkout flow agree again; `pnpm typecheck` now passes.
- **Restored work that was reverted by accident.** `4c3f933` was committed from a copy of `App.tsx` predating PR #8, so committing it removed everything that PR added — the checkout wiring, the derived category filter, the real contact footer, the empty book-club section, and the copy boxes all came back to their placeholder state. Git recorded it as intentional because a commit built from a stale file is indistinguishable from a deliberate deletion. All of it is re-applied here **on top of** the newer profile work, which is kept.
- Catalog cache key bumped to `v2`. `copies` was added to `Book` and `App.tsx` now calls `book.copies.find(...)` during checkout, but entries written by the previous build have no `copies` field and `readCache()` only checks that `books` is an array — so a surviving old entry made that call throw on `undefined`. Bumping the key discards them.
- Removed the `ponytail` dependency. Unrelated to this project ("Rethinking maintenance of multiple sites"), imported nowhere, and added incidentally — an unused third-party package in an app that handles auth is surface area for nothing.
- `main` now typechecks. It had three unused-binding errors: a leftover `supabase` import, the mockup `STAFF` array, and a dead `onLogin` prop on `LoginModal` (vestigial from the one-time-code flow — magic links complete on redirect, so there's nothing for the modal to hand back).
- Checkout looks copies up in the database instead of in `book.copies`, which comes from a cache up to five minutes old and can't see holds at all. It also tries another copy if the first is taken mid-checkout, invalidates the cache afterwards, reports partial failures by title, and leaves failed books in the cart rather than clearing everything.
- The account menu closes on outside click and Escape.
- Home-page category shortcuts use the four largest real categories and actually search for them; they were `Fiction`/`Non-Fiction`/`Spiritual`/`History` — none of which exist here — and dropped you on an unfiltered catalog.

### Added
- Playwright E2E test framework (`pnpm test:e2e`), with sample tests covering the home-page search flow and the public books API — see [tests/README.md](tests/README.md). Auth-session token minting is a known gap (magic-link auth has no API grant to automate yet).
- CI now typechecks, builds, and rejects committed conflict markers (`.github/workflows/verify.yml`), on pushes to `main` as well as pull requests. Until now `require-changelog` was the only check and it only ran on PRs, so a direct push to `main` was verified by nothing — and code that didn't compile reached `main` twice. `pnpm typecheck` is a script now, because `vite build` strips types without checking them and passes regardless.
- Email + one-time-code auth in `src/lib/auth.ts` (`requestSignInCode` / `verifySignInCode` / `signOut` / `getCurrentPatron` / `onAuthChange`); `LoginModal` is email → code, no library card / typed name. Display name is the email local-part until a profile table exists.
- `fetchBooks()` reads the real catalog from `books` + `copies` instead of throwing. Two things that aren't obvious from the code: the embedded `copies` select has to name its columns because `copies(*)` is rejected by the column-level grants added in 0.1.0, and the query is paged so it won't silently truncate at PostgREST's 1000-row cap as the catalog grows.
- Copies with a retired status (`lost`/`damaged`/`withdrawn`) are left out of both the available and total counts, so a book with permanently missing copies doesn't read as "3 of 5 available" forever. Nothing writes those statuses yet — only `available` and `checked_out` exist today.
- The catalog is cached in `localStorage` for five minutes rather than re-downloaded on every page load (~105 KB each time, for data that barely changes). Overlapping calls share one request, which also collapses the duplicate fetch `React.StrictMode` causes in dev. Five minutes matches the reservation hold window, so it adds no staleness the checkout flow doesn't already tolerate. `invalidateBooksCache()` is exported for the checkout flow to call once it exists.
- `staff` table, `is_staff()` helper, and a `return_book()` Postgres function (`supabase/migrations/0002_staff_role_and_returns.sql`) — closes the "no return path" and "no admin role" gaps: staff membership is granted by inserting a row via the Supabase Table Editor (no code or service-role access needed), and `return_book()` marks a checkout returned and puts the copy back on the shelf. No UI calls it yet — there's no admin panel — so it's callable directly via the SQL Editor or `supabase.rpc()` in the meantime.
- `thought_of_the_day` table (`supabase/migrations/0003_thought_of_the_day.sql`), public read policy, no client writes. Updated `thoughtForTheDay.ts`'s TODO and `ThoughtForTheDay` type to match the real (5-column) schema instead of the old 2-column plan. Table is empty until the importer below runs for the first time.
- Thought-for-the-day importer in `tools/thought-of-the-day/`: a Google Apps Script on a daily trigger that parses the Sai Inspires group email and upserts into `thought_of_the_day`, with setup instructions in its README. Email rather than scraping because all three web sources turned out unusable — the site renders its content with JavaScript so a plain fetch returns empty placeholders, `archive.sssmediacentre.org` serves a broken TLS chain, and the Google Group archive is private. Only the import side; nothing reads the table yet.
- `fetchThoughtForTheDay()` reads the imported thought — the newest row, including future-dated ones. The emails are published on India time, so from about 2pm Pacific the newest row is dated tomorrow; showing it straight away was preferred over holding it until midnight, which would leave the section blank for the rest of every day and all of the first one. Two consequences: don't label the section "today's thought" if the date is displayed, and a broken importer is invisible on the page because the last row keeps serving — the trigger's failure notifications are the only warning. Nothing renders it yet; `App.tsx` has no thought-of-the-day section.
- New `AboutPage` section, "Reviews & Feedback" (`src/lib/reviews.ts`), same Google Form pattern as volunteer sign-up — name, contact, a review-type dropdown, and a text box. Not per-book reviews shown on the site; that bigger version is noted as an open decision for later.
- Site-wide password gate (`src/lib/siteAccess.ts`, `SiteGate` in `App.tsx`) — nothing renders until the shared community password is entered once; remembered afterward via `localStorage`. Not real data security (the catalog's RLS policies still allow public reads directly against Supabase) — see the file's comment for the reasoning. Sits in front of the existing public-browsing / signed-in-patron tiers, doesn't change either.
- `siteInfo.ts` now has the real meeting room (`MEETING_ROOM`) and weekly timings (`WEEKLY_TIMINGS`) — not wired into `App.tsx` yet, that's a task for the team (see `project-instructions/README.md`).
- Site-wide bigger UI via `zoom: 1.15` on `html` (`src/index.css`) for readability — `zoom`, not a font-size bump, since every style in `App.tsx` is a hardcoded px inline style rather than rem-based.

- Custom SMTP configured on the Supabase project, so auth emails actually send — the built-in sender caps at a handful per hour and is explicitly not for production. The whole flow is verified end to end with no app code, against the two REST endpoints `signInWithOtp`/`verifyOtp` wrap: `POST /auth/v1/otp` returns 200 and a six-digit code arrives, `POST /auth/v1/verify` exchanges it for an `access_token`. Nothing unknown is left in the auth backend, so `auth.ts` is now wiring around calls known to work — both commands are in `project-instructions/README.md` for isolating app bugs from backend ones. Caveat: mail currently goes out through a Gmail account and **codes land in spam**, which unblocks development but not real members; see Open decisions there.

- Daily Thought page at `/thought`, linked from the nav — the short quote as the centrepiece, then the teaser line, the discourse split on its paragraph breaks, and the attribution. Handles loading, error and empty states. Deliberately **not** labelled "today's thought": the mail is published on India time, so the newest row is usually dated tomorrow and a "today" label would contradict the date shown next to it. Dates are formatted from their parts rather than `new Date(iso)`, which parses as UTC midnight and would render every thought a day early anywhere west of Greenwich.
- Real URLs for each page via `react-router-dom` (`/`, `/catalog`, `/thought`, `/community`), replacing the state-based view switching — pages can now be linked to, bookmarked and refreshed, and the back button moves between them instead of leaving the site. Unknown paths redirect home, and scroll resets on navigation. Two things to know: book detail is still component state so individual books have no URL yet, and `BrowserRouter` needs the host to serve `index.html` for unknown paths (Vercel/Netlify do this for Vite SPAs by default; a plain static server will 404 when someone refreshes `/catalog`).

- Checkout actually works. The cart's button says "Check Out N Books" instead of "Submit Hold Requests" and calls `checkoutBookByCode()`, which asks the database for an available copy at the moment of checkout rather than trusting the cached catalog — the cache carries no copy labels, and a copy held in someone else's cart still reads as available because the hold lives in `reserved_until`, which column grants hide from the client. Several candidates are fetched so a copy lost to someone else mid-checkout becomes a retry rather than an error. Afterwards the cache is invalidated and the catalog refetched, and partial failures are reported by title with only those books left in the cart.
- One-time patron details form, shown before a first checkout: name and phone, validated (accepts `(555) 123-4567`, `555.123.4567`, `+1 555 123 4567`; rejects anything that isn't a plausible US number) and normalised to one format. Stored in the auth user's `user_metadata` rather than a `patrons` table, which still doesn't exist — fine for someone's own contact details, but note the same field is deliberately *not* used for staff membership, since users can write their own metadata. The saved name replaces the email local-part in the top-right button.
- Account menu in the top right. Clicking your name used to sign you out on the spot; it now opens a menu showing which account you're signed in as, with an explicit Sign Out. Closes on outside click or Escape.

### Changed
- Catalog category filter is built from the books actually loaded instead of the Figma placeholder `['All Categories', 'Fiction', 'Non-Fiction']`. The library has neither Fiction nor Non-Fiction, so picking either filtered every book out — the dropdown was worse than useless. Near-identical names are deliberately not merged: the data really does contain three spellings of "Books by N Kasturi", and hiding that in the UI would disguise a data problem being fixed at the source.
- Thought for the Day shows the short quote *after* the discourse rather than before it, matching the order of the email it comes from.
- Contact footer uses the real centre name, address and room from `siteInfo.ts`, replacing '418 Elm Street' / '(614) 555-0187' / 'hello@sailibrary.org'. The Phone and Email columns are gone rather than filled in: no public number or address exists in the project, and an invented one on a real site is worse than none.
- `auth.ts` stubs reshaped around the email + one-time-code flow: `requestSignInCode()` and `verifySignInCode()` replace `signIn(cardId, name)`, since a code flow is inherently two steps, and `onAuthChange()` is added so the UI tracks token refresh and cross-tab sign-out. `cardId` is gone from `Patron`. Still unimplemented — each function carries a `TODO(team)` naming the exact Supabase call.
- The task list now specifies email + one-time-code authentication, and drops library cards. Cards were Figma mockup leftovers — no card number exists anywhere in the database, and one couldn't serve as a credential regardless since it's printed on the card. Adds open decisions for who may sign up and who runs the mail sender.
- README now names a direct contact for repo access and Supabase credentials instead of "whoever owns this repo."
- Closed two open decisions: signup is open (`shouldCreateUser: true`, no member pre-loading) and the admin role now exists (`staff` table). `requestSignInCode()`'s TODO and the task list are updated accordingly. SMTP setup and category data cleanup stay open but are now flagged as the project owner's job, not the team's.
- Volunteer sign-up simplified to name / contact / area-of-interest, and no longer a custom Supabase-backed form — `AboutPage` now links out to an external Google Form (`VOLUNTEER_FORM_URL` in `src/lib/volunteers.ts`, not yet set) instead. Cheaper to maintain for a small team and comes with a response spreadsheet for free.

### Removed
- The five hardcoded book club sessions — "World Fiction Evening" on Calvino, "Science & Ideas" on Sapiens, Dostoevsky — hosted by the mockup's invented staff, with working "Reserve a Spot" buttons. The section stays and shows an empty state; real sessions arrive when `bookClub.ts` is built.
- The numbered copy boxes on the book detail page. They said nothing the "3 of 5 Available" line above them didn't, and scaled badly for the book with nine copies.
- Book donations feature (form + info section in `AboutPage`, `src/lib/donations.ts`) pulled from V1 scope entirely — deferred, not abandoned, may return as a later feature.

### Fixed
- The thought-of-the-day importer's setup docs said to use a new-style `sb_secret_` key, which cannot work: Supabase rejects secret keys when the `User-Agent` looks like a browser, Apps Script's starts with `Mozilla/5.0`, and Apps Script strips any `User-Agent` you set. It now says to use the legacy `service_role` JWT, and notes that legacy keys retire at the end of 2026 along with the two ways out (an Edge Function in front, or moving the job to GitHub Actions over IMAP).

## [0.1.0] - 2026-08-05

### Added
- Supabase-backed stub layer in `src/lib/`: catalog reads, patron auth, race-safe checkout with 5-minute cart holds, book club RSVP scaffolding, and stubs for events, thought-of-the-day, volunteer/donation forms, and site info — none implemented yet, each with a `TODO(team)` describing the approach.
- `checkouts`/`copies` reservation schema, RLS policies, and Postgres functions applied to Supabase (`supabase/migrations/`).
- Supabase CLI initialized and linked to the project.
- `README.md` as a from-scratch setup guide, and `project-instructions/` with the task checklist and git workflow.

### Fixed
- `vite.config.ts` had a hard dependency on a Figma Make-generated file that doesn't exist outside that platform, which broke `pnpm dev`/`pnpm build` for anyone doing a plain clone.
- `.env.example` was silently excluded by the `.gitignore` pattern meant only for `.env` and was never actually committed.
- The catalog's public read policy exposed `reserved_by` (who has a copy on hold) to anyone; restricted via column-level grants.
