import { createClient } from '@supabase/supabase-js'
import { localSupabase } from './local-supabase'

/** Service-role client for the local database: bypasses every access rule. Test process only, never a browser. */
export function createAdminClient() {
  const { url, secretKey } = localSupabase()
  return createClient(url, secretKey, { auth: { autoRefreshToken: false, persistSession: false } })
}

/** Anon client, for exchanging a magic-link token_hash the same way the real app's client would. */
export function createAnonClient() {
  const { url, publishableKey } = localSupabase()
  return createClient(url, publishableKey, { auth: { autoRefreshToken: false, persistSession: false } })
}
