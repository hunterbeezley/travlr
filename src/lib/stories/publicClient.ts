import 'server-only'
import { createClient } from '@supabase/supabase-js'

/**
 * A client with no session, for pages shared between visitors. It can only
 * ever read what a signed-out visitor may see, so a draft can't end up in a
 * cached page.
 */
export function createPublicClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { auth: { persistSession: false } }
  )
}
