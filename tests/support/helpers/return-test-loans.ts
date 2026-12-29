import type { Session } from '@supabase/supabase-js'
import { mintSessionForEmail } from '../mint-session'
import { createAnonClient, testPatronEmail, testStaffEmail } from '../supabase-admin'

async function clientFor(session: Session) {
  const client = createAnonClient()
  const { error } = await client.auth.setSession(session)
  if (error) throw error
  return client
}

/**
 * Puts back every book the seeded test patron has reserved or on loan. The
 * suite runs against the real library, so a book it leaves out is one that
 * real patrons can't borrow. Only ever touches the test patron's own books,
 * through the same functions the app calls.
 */
export async function returnTestPatronBooks(): Promise<void> {
  const patron = await clientFor(await mintSessionForEmail(testPatronEmail()))
  const staff = await clientFor(await mintSessionForEmail(testStaffEmail()))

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
