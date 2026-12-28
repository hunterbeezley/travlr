import 'server-only'
import { createClient } from '@supabase/supabase-js'
import type { StoryImage } from './types'

const IMAGE_BUCKET = 'travlr-images'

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

export function toImage(path: string, alt: string): StoryImage {
  const encodedPath = path.split('/').map(encodeURIComponent).join('/')
  return {
    src: `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/${IMAGE_BUCKET}/${encodedPath}`,
    alt,
  }
}
