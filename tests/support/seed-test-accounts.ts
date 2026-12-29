// The two accounts the suite signs in as, created in the local database at the
// start of every run (see global-setup.ts). Safe to repeat.
import { TEST_PATRON_EMAIL, TEST_STAFF_EMAIL } from './local-supabase'
import { createAdminClient } from './supabase-admin'

async function findUserByEmail(admin: ReturnType<typeof createAdminClient>, email: string) {
  // No admin.auth.admin.getUserByEmail() in this supabase-js version - list and filter.
  // The test project has few enough users that pagination isn't a concern here.
  const { data, error } = await admin.auth.admin.listUsers()
  if (error) throw error
  return data.users.find(user => user.email?.toLowerCase() === email.toLowerCase()) ?? null
}

async function ensureUser(admin: ReturnType<typeof createAdminClient>, email: string) {
  const existing = await findUserByEmail(admin, email)
  if (existing) return existing

  const { data, error } = await admin.auth.admin.createUser({ email, email_confirm: true })
  if (error) throw error
  return data.user
}

async function seedPatron() {
  const admin = createAdminClient()
  const email = TEST_PATRON_EMAIL
  const user = await ensureUser(admin, email)

  // Checkout requires a complete profile (first/last/phone) - see
  // src/App.tsx's submitHoldRequests() and ProfilePage. Seeded once here so
  // individual specs don't need to fill this in themselves.
  const { error } = await admin
    .from('profiles')
    .upsert(
      { id: user.id, email: email.toLowerCase(), first_name: 'Playwright', last_name: 'Patron', phone: '555-0100' },
      { onConflict: 'id' },
    )
  if (error) throw error
}

async function seedStaff() {
  const admin = createAdminClient()
  const email = TEST_STAFF_EMAIL
  const user = await ensureUser(admin, email)

  const { error: profileError } = await admin
    .from('profiles')
    .upsert(
      { id: user.id, email: email.toLowerCase(), first_name: 'Playwright', last_name: 'Staff', phone: '555-0101' },
      { onConflict: 'id' },
    )
  if (profileError) throw profileError

  // staff is keyed by email, not user_id - see
  // supabase/migrations/0013_reconcile_staff_email_schema.sql.
  const { error: staffError } = await admin.from('staff').upsert({ email: email.toLowerCase() }, { onConflict: 'email' })
  if (staffError) throw staffError
}

export async function seedTestAccounts() {
  await seedPatron()
  await seedStaff()
}
