import 'server-only'
import { createPublicClient } from './publicClient'

// The most rows Supabase returns at once by default. Past this, the sitemap
// needs to load stories in pages.
const MAX_STORIES = 1000

interface AddressRow {
  slug: string
  updated_at: string
  author: { username: string }
}

export interface StoryAddress {
  username: string
  slug: string
  updatedAt: string
}

/** Where every published story lives, newest first */
export async function getStoryAddresses(): Promise<StoryAddress[]> {
  const { data, error } = await createPublicClient()
    .from('stories')
    .select('slug, updated_at, author:users!stories_user_id_fkey!inner(username)')
    .eq('status', 'published')
    .not('author.username', 'is', null)
    .order('published_at', { ascending: false })
    .limit(MAX_STORIES)
    .overrideTypes<AddressRow[], { merge: false }>()

  if (error) throw new Error(`Failed to load story addresses: ${error.message}`)
  return data.map(row => ({ username: row.author.username, slug: row.slug, updatedAt: row.updated_at }))
}
