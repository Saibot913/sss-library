# SSS Library

React + Vite + Tailwind CSS front end for the library catalog, backed by Supabase. Originally scaffolded in Figma Make; runs as a normal standalone project now — `vite.config.ts` only uses Figma Make-specific config when that platform's generated files are present, and falls back to plain defaults otherwise.

## Working rules

- **Merging a PR with a migration changes the live database** within seconds: Supabase applies new files in `supabase/migrations/` on every merge to `main`. Say so in the PR. Never edit a migration that's already merged; add a new one.
- Ask the owner before anything else that changes the live database, or a Supabase, Netlify or GitHub setting, and before merging any PR.
- Never push to `main`. Follow [GIT_WORKFLOW.md](project-instructions/GIT_WORKFLOW.md), and add a line under `[Unreleased]` in `CHANGELOG.md` in every PR.
- This repo is public. No secrets, and no real patron data in code, tests, screenshots or PRs.
- Before a PR: `pnpm typecheck`, `pnpm build`, and the tests for what you touched. A new table or database function also needs a case in `supabase/tests/rls_test.sql`.
- Reviewing: check `git diff --stat` for deletions nobody meant to make, then use the `bmad-code-review` skill in `.claude/skills/`. Add `bmad-testarch-test-review` when tests changed, and `bmad-testarch-nfr` for migrations, access rules or sign-in.
- What's open is in [planning_docs/todo.md](planning_docs/todo.md).

## Development Server

Not auto-started outside the Figma Make platform. Run `pnpm dev` to start it (see [README.md](README.md) for full setup, including the required `.env`). If this project is open inside Figma Make specifically, that platform runs its own dev server on `$PORT` automatically and you don't need to start one.

- Hot reload: changes to source files are reflected immediately.

## Key Files

- `src/App.tsx` - Main application component (all pages/UI currently live in this one file)
- `src/main.tsx` - React entry point
- `src/index.css` - Global styles and Tailwind CSS import
- `src/lib/` - Supabase data layer (catalog, auth, checkouts, etc.) — see [README.md](README.md) for what each file does. `help.ts` holds the Help page guide, FAQ and issue-form URL; `welcomePrompt.ts` tracks the first-visit sign-in popup
- Loan lifecycle: cart Check Out **reserves** (5 days) -> patron Check Out on My Books -> Return -> return shelf -> staff Back on Shelf. See `planning_docs/history.md` and `supabase/migrations/20261016*`
- `package.json` - Dependencies and scripts
- `vite.config.ts` - Vite configuration
- `.mise.toml` - Toolchain versions (Node.js, pnpm)
- `supabase/migrations/` - SQL run against the Supabase project (tables, RLS policies, functions)
- `tests/` - Playwright E2E tests — see [tests/README.md](tests/README.md) for setup, and conventions
- `playwright.config.ts` - Playwright configuration

## Testing

Tests use a throwaway local database: run `pnpm db:start` first (needs Docker). `pnpm test:db` tests the access rules and `pnpm test:e2e` runs the Playwright suite (`pnpm test:e2e:headed` / `:debug` for interactive runs). See [tests/README.md](tests/README.md) before adding tests — it covers the fixture conventions (always import `test`/`expect` from `tests/support/merged-fixtures`, never `@playwright/test` directly) and how signed-in specs mint a real session server-side via the service-role key.

## Styling

This project uses **Tailwind CSS v4** for styling. Use Tailwind utility classes directly in JSX. Tailwind is loaded via the Vite plugin — no PostCSS config needed. Note: `src/App.tsx` currently uses inline `style={{...}}` objects throughout rather than Tailwind classes — be aware of this existing pattern before assuming Tailwind classes are in use there.
<!-- pane-agent-context:start -->
## Pane

This repository is used with [Pane](https://runpane.com). Drive it with the CLI or the `pane` MCP server.

Pane: one per feature (one worktree, one branch). Before creating one, find the feature's Pane (`runpane panes list --json`, match the branch) and create one only when none exists. Tab: reviews, review reruns, QA, fixes and follow-ups for a feature go in new tabs in its Pane (`runpane panels create --pane <id>`), never a new Pane or a plain `git worktree`. With the MCP tools, open a tab with `panels_create`, or `agents_start` with `pane`.

When you need the person (a choice, an approval, a short answer), call the `notify` MCP tool (or `runpane notify`) instead of asking in the terminal. If it returns `waiting`, call it again with `resume`; if it returns `unavailable`, ask in the terminal. Claude's own card (AskUserQuestion) is only for a quick question in the chat the person is typing in, about their latest message, that steers only this turn; everything else is an approval card, and Codex and other agents always use one. A worker in a Pane Session (`PANE_SESSION_DIR` set, `PANE_ORCHESTRATION_SESSION_ID` unset) doesn't call `notify`: it reports blocked to its orchestrator with `runpane report --state blocked --question "<question>"`. Its orchestrator relays that card with `runpane notify --relays <item> ...`, the answer goes straight to the worker's tab, and the orchestrator records it with `runpane inbox ack <item> --decision <D-n>`. For an API key, token or password, call `secrets_request` (or `runpane secrets request`), never `ask`; if that returns `unavailable`, ask the person to save it in Pane under Settings > Secrets. For a secret from 1Password, call `secrets_lease` (or `runpane secrets lease`) and wait; on `SECRET_LEASE_ENDED`, run the next step it names.

To free disk or memory, run `runpane machine health` and delete only with `runpane machine cleanup` (a dry run until `--yes`), never `rm`. Put QA roots and test instances in the Pane's scratch folder (`$PANE_SCRATCH_DIR`).

CLI: `npm i -g runpane` (or `npx --yes runpane@latest`), then `runpane doctor --json`. Full command reference: `runpane agent-context --json`.

Devices: the `device_*` MCP tools (or `runpane devices`) open an iOS simulator or Android emulator as a tab in the calling Pane, then drive it. `runpane docs read --doc docs/DEVICES.md` has the rest.

Browser work in Pane: for any work in a web page (opening it, reading a signed-in page, clicking, typing, screenshots, checking your own change), use Pane's browser tools, browser_* or runpane browser. They drive Pane's browser, which is shared with the person and signed in as them. Use another browser tool (Claude in Chrome, Playwright MCP, a Playwright or Puppeteer script, curl on a page that needs sign-in) only when browser_* is unavailable, when it fails twice on the same step, or when the person names that tool. Public pages you only need to read may use web fetch.

MCP: packaged Pane registers a stdio server named `pane` with Claude Code, Codex, and Cursor. Check the connection with `claude mcp list`, `codex mcp list`, or `agent mcp list`. Cursor may ask you to enable `pane` with `agent mcp enable pane`. If tools are missing, add it in the agent's MCP settings: Claude Code `claude mcp add --scope user pane -- npx --yes runpane@latest mcp`; Codex (`~/.codex/config.toml`) table `[mcp_servers.pane]` with `command = "npx"` and `args = ["--yes", "runpane@latest", "mcp"]`; Cursor (`~/.cursor/mcp.json`) uses `mcpServers.pane` with the same `npx` command and args; any other stdio client uses them too.
<!-- pane-agent-context:end -->
