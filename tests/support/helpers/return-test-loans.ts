import type { Session } from '@supabase/supabase-js'
import { mintSessionForEmail } from '../mint-session'
import { TEST_PATRON_EMAIL, TEST_STAFF_EMAIL } from '../local-supabase'
import { createAnonClient } from '../supabase-admin'

async function clientFor(session: Session) {
  const client = createAnonClient()
  const { error } = await client.auth.setSession(session)
  if (error) throw error
  return client
}

/**
 * Puts back every book the test patron has reserved or on loan, so one test's
 * loans don't use up the few copies the next test needs. Goes through the same
 * functions the app calls.
 */
export async function returnTestPatronBooks(): Promise<void> {
  const patron = await clientFor(await mintSessionForEmail(TEST_PATRON_EMAIL))
  const staff = await clientFor(await mintSessionForEmail(TEST_STAFF_EMAIL))

  const call = async (client: typeof patron, fn: string, args = {}) => {
    const { data, error } = await client.rpc(fn, args)
    if (error) throw new Error(`Returning the test patron's books: ${fn} failed: ${error.message}`)
    return (data ?? []) as { full_label: string }[]
  }

  for (const { full_label } of await call(patron, 'my_active_reservations')) {
    await call(staff, 'staff_release_reservation', { p_full_label: full_label })
  }
  for (const { full_label } of await call(patron, 'my_active_checkouts')) {
    await call(patron, 'return_my_book', { p_full_label: full_label })
    await call(staff, 'staff_reshelve_book', { p_full_label: full_label })
  }
}
