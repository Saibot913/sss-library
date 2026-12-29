# Tests

End-to-end tests for the SSS Library app, using Playwright.

Everything runs against a throwaway Supabase on your own computer (or inside
the CI job), filled with made-up books. The suite never touches the live
library and needs no keys or `.env` file.

## Setup

You need Docker running, the
[Supabase CLI](https://supabase.com/docs/guides/local-development/cli/getting-started)
and `psql`.

```bash
pnpm install
npx playwright install --with-deps chromium
pnpm db:start     # first time downloads a few GB
```

`pnpm db:start` creates an empty database, applies every file in
`supabase/migrations/` in order, then loads `supabase/seed.sql`. Afterwards:

- `pnpm db:reset` rebuilds it from scratch. Run it after changing a migration
  or the seed data.
- `pnpm db:stop` shuts it down. If Docker runs in Colima, `colima stop` also
  gives back the memory.

The suite starts its own dev server on port 8458, so a `pnpm dev` you have open
on 8457 (which uses the live library) is left alone.

### It refuses to run against live

[`tests/support/local-supabase.ts`](support/local-supabase.ts) gets the address
and keys from `supabase status`, and stops the run unless the address is this
computer. An old `tests/.env` is ignored; delete it if you have one, since it
holds a live key.

### Test accounts

Two made-up accounts, a patron and a staff member, are created at the start of
every run by [`seed-test-accounts.ts`](support/seed-test-accounts.ts). Specs
that sign in (`test.use({ authSessionEnabled: true })`) get a real session from
the local database: see [`mint-session.ts`](support/mint-session.ts) and
[`auth-fixture.ts`](support/auth-fixture.ts). The patron is the default; for
staff, use `test.use({ authOptions: { userIdentifier: TEST_STAFF_EMAIL } })`.

## Running tests

```bash
pnpm test:db             # access rules only, a few seconds
pnpm test:e2e            # headless, once
pnpm test:e2e:headed     # watch the browser
pnpm test:e2e:debug      # step through with the Playwright inspector
```

View the last HTML report: `npx playwright show-report`.

## Architecture

- `tests/e2e/` — spec files (`*.spec.ts`)
- `supabase/tests/rls_test.sql` — the access rules, tested directly in the
  database as a signed-out visitor, a patron, another patron and staff. A new
  table without row level security, or a new function missing from its list,
  fails the test. Everything it does is rolled back.
- `supabase/seed.sql` — the made-up catalog. Never put real people in it.
- `tests/support/merged-fixtures.ts` — the **only** place specs import `test`
  from. Composes `@seontechnologies/playwright-utils` fixtures (API requests,
  network interception, network-error monitoring, `recurse`) with this
  project's own auth fixture via `mergeTests`. Never import `test` from
  `@playwright/test` directly in a spec.
- `tests/support/auth-fixture.ts` — Supabase auth provider. This app signs
  patrons in via magic-link email (`src/lib/auth.ts`), which has no
  password/API grant a test can drive directly, so `manageAuthToken` mints a
  real session server-side via the service-role admin API instead — see
  `tests/support/mint-session.ts` and the "Auth" section above.
- `tests/support/global-setup.ts` — runs once before all tests; checks the
  catalog is there, creates the test accounts and registers the auth provider.
- `tests/support/helpers/data-factories.ts` — test data builders. Uses
  `crypto.randomUUID()`/`Date.now()` rather than Faker (not installed).

## Conventions

- Every spec imports `test`/`expect` from `../support/merged-fixtures`, not
  `@playwright/test`.
- Use `apiRequest` (from the merged fixtures) for API calls, not the raw
  Playwright `request` object.
- Use `interceptNetworkCall({ url })` to observe/stub network calls in UI
  tests, not `page.route`/`page.waitForResponse`.
- Never use `page.waitForTimeout()` — use `recurse()` or Playwright's
  built-in auto-waiting `expect(...)` assertions instead.
- This app has no `data-testid` convention yet — samples use role/text/
  placeholder selectors grounded in real UI copy
  (`getByRole`, `getByPlaceholder`). Prefer `data-testid` for anything
  brittle (dynamic text, icon-only buttons) going forward, and note it if
  you add the convention.
- Tag priority with `[P0]`/`[P1]`/etc. in test titles.

## Write-time enforcement

`.claude/hooks/tea-enforce.cjs` runs on every Write/Edit/Bash call touching
files matched by `testGlobs` in `.tea/enforce-config.json` (currently
`tests/**/*.spec.{ts,js}`), plus a sweep when a Claude Code turn ends. It
blocks banned patterns (`.only`, `page.waitForTimeout`, `page.route`/raw
`request.*` on app endpoints, `console.log` in tests, etc.) at write time
instead of waiting for review. Severity comes from
`bmad-testarch-test-review`'s criteria registry, not the hook itself. To
turn a specific rule off, add it to `disabledRules` in
`.tea/enforce-config.json` and say why in the commit — don't edit the hook
script itself (it's a byte-for-byte copy checked against a hash in that same
config file). The hook fails open: if it errors, the write goes through.

## CI

Wired into [`.github/workflows/e2e.yml`](../.github/workflows/e2e.yml),
runs on every PR into `main`. It builds the database inside the job, runs
`pnpm test:db`, then the Playwright suite. It uses no repo secrets, so it works
on Dependabot PRs too. Uploads `playwright-report/`/`test-results/` as
artifacts on failure.

## Knowledge base

The scaffolding follows patterns from BMAD's `tea` module knowledge base
(tracked in this repo at `.claude/skills/bmad-testarch-test-review/resources/knowledge/`
and `.claude/skills/bmad-testarch-nfr/resources/knowledge/` — only the skills
this project's review tooling actually calls are kept, `bmad-testarch-framework`
isn't one of them) — see `playwright-utils-mandate.md`, `auth-session.md`,
`playwright-config.md`, `data-factories.md`.

## Notes added in v1 edits

- **Serial runs.** `playwright.config.ts` uses one worker: the checkout and staff-return specs both reserve copies for the same seeded patron and would otherwise click each other's reservations.
- **`grantSiteAccess` helper.** There is no site password any more. The helper (kept under its old name) now just marks the first-visit sign-in popup as already seen, so it doesn't cover the page under test.
- **Books go back.** The seed has only a few copies. Any spec that reserves or checks out must have `test.afterEach(returnTestPatronBooks)` (`tests/support/helpers/return-test-loans.ts`), so the next one finds them free.
- **Loan lifecycle.** `staff-return.spec.ts` walks reserved -> checked out -> return shelf -> back on shelf; `checkout.spec.ts` covers the cart reservation dialog and the patron's Check Out.
