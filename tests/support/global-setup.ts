import { rmSync } from 'node:fs'
import { authStorageInit, configureAuthSession } from '@seontechnologies/playwright-utils/auth-session'
// Registers the provider as a side effect; see tests/support/auth-fixture.ts
import './auth-fixture'
import { seedTestAccounts } from './seed-test-accounts'
import { createAdminClient } from './supabase-admin'

async function globalSetup() {
  // Saved sign-ins from an earlier run stop working once the database is rebuilt.
  rmSync('.auth', { recursive: true, force: true })

  // Without the seeded catalog every spec would just time out on an empty page.
  const { count, error } = await createAdminClient().from('books').select('*', { count: 'exact', head: true })
  if (error) throw error
  if (!count) throw new Error('The local database has no books. Rebuild it with `pnpm db:reset`.')
  await seedTestAccounts()

  // playwright-utils deviation: passing storageDir to configureAuthSession()
  // has no effect on where authStorageInit() actually writes (it always uses
  // process.cwd()/.auth regardless of what runs first) - so this accepts
  // that default rather than configuring a path that gets ignored.
  authStorageInit()
  configureAuthSession({})
  // Not calling authGlobalInit() here: sessions are minted on demand per spec
  // (see mint-session.ts and auth-fixture.ts), not eagerly for every run.
}

export default globalSetup
