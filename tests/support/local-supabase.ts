import { execFileSync } from 'node:child_process'
import path from 'node:path'

// Every address and key the suite uses comes from the Supabase running on this
// machine (`supabase start`). No .env file is read, so a live key left in one
// can't reach a test.

const root = path.resolve(import.meta.dirname, '../..')

/** Throws unless `url` is this machine. An allowlist, so no hosted project (live included) ever qualifies. */
export function assertLocal(name: string, url: string): void {
  const { hostname } = new URL(url)
  if (!['127.0.0.1', 'localhost', '[::1]'].includes(hostname)) {
    throw new Error(
      `Refusing to run: ${name} points at ${hostname}. The tests borrow books, create accounts and delete data, so they only run against a local Supabase. See tests/README.md.`,
    )
  }
}

function readStatus(): Record<string, string> {
  let output: string
  try {
    output = execFileSync('supabase', ['status', '--output', 'env'], { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] })
  } catch {
    throw new Error('Local Supabase is not running. Start it with `pnpm db:start` (needs Docker) - see tests/README.md.')
  }
  return Object.fromEntries([...output.matchAll(/^([A-Z0-9_]+)="?(.*?)"?$/gm)].map(match => [match[1], match[2]]))
}

export type LocalSupabase = { url: string; publishableKey: string; secretKey: string }

// Playwright reloads this in every worker process, so the answer is passed on
// through the environment rather than asking the CLI again each time.
const HANDOFF = 'SSS_LOCAL_SUPABASE'

export function localSupabase(): LocalSupabase {
  const handedOver = process.env[HANDOFF]
  if (handedOver) {
    const settings = JSON.parse(handedOver) as LocalSupabase
    assertLocal('Supabase', settings.url)
    return settings
  }
  const status = readStatus()
  const url = status.API_URL
  const publishableKey = status.PUBLISHABLE_KEY ?? status.ANON_KEY
  const secretKey = status.SECRET_KEY ?? status.SERVICE_ROLE_KEY
  if (!url || !publishableKey || !secretKey) throw new Error('`supabase status` did not report an API URL and keys.')
  assertLocal('Supabase', url)
  const settings = { url, publishableKey, secretKey }
  process.env[HANDOFF] = JSON.stringify(settings)
  return settings
}

/** The localStorage key supabase-js keeps the session under: `sb-<first label of the host>-auth-token`. */
export function sessionStorageKey(): string {
  return `sb-${new URL(localSupabase().url).hostname.split('.')[0]}-auth-token`
}

// Made-up accounts that exist only in the local database.
export const TEST_PATRON_EMAIL = 'playwright-test-patron@sss-library-test.invalid'
export const TEST_STAFF_EMAIL = 'playwright-test-staff@sss-library-test.invalid'
