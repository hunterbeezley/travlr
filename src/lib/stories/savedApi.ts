import { logger } from '@/lib/logger'
import { supabase } from '@/lib/supabase'
import { CITY_STORY_COLUMNS, toCityStory, type CityStoryRow } from './cityStory'
import { getDeviceSaves, setDeviceSaves } from './savedOnDevice'
import type { CityStory } from './search'

function fail(action: string, error: { message: string }): never {
  logger.error(`Failed to ${action}:`, error.message)
  throw new Error(`Failed to ${action}`)
}

/** Null when signed out, including when an old session has expired */
export async function getSignedInUserId(): Promise<string | null> {
  const { data } = await supabase.auth.getSession()
  return data.session?.user.id ?? null
}

/** Move saves made before signing in to the account */
async function moveDeviceSaves(userId: string): Promise<void> {
  const ids = getDeviceSaves()
  if (ids.length === 0) return

  // One story that's since been taken down would make the whole insert fail
  const { data, error } = await supabase.from('stories').select('id').in('id', ids)
  if (error) fail('check saved stories', error)
  if (data.length > 0) {
    const { error: insertError } = await supabase
      .from('saved_stories')
      .upsert(data.map(({ id }) => ({ user_id: userId, story_id: id })), { ignoreDuplicates: true })
    if (insertError) fail('move saved stories', insertError)
  }
  setDeviceSaves([])
}

/** Newest first */
export async function loadSavedIds(userId: string): Promise<string[]> {
  await moveDeviceSaves(userId)
  const { data, error } = await supabase
    .from('saved_stories')
    .select('story_id')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
  if (error) fail('load saved stories', error)
  return data.map(row => row.story_id)
}

export async function storeSave(userId: string, storyId: string, isSaved: boolean): Promise<void> {
  const { error } = isSaved
    ? await supabase
        .from('saved_stories')
        .upsert({ user_id: userId, story_id: storyId }, { ignoreDuplicates: true })
    : await supabase.from('saved_stories').delete().eq('user_id', userId).eq('story_id', storyId)
  if (error) fail('update saved story', error)
}

/** Stories that are still published, in the order given */
export async function loadStories(ids: string[]): Promise<CityStory[]> {
  if (ids.length === 0) return []
  const { data, error } = await supabase
    .from('stories')
    .select(CITY_STORY_COLUMNS)
    .in('id', ids)
    .eq('status', 'published')
    .overrideTypes<CityStoryRow[], { merge: false }>()
  if (error) fail('load stories', error)
  const position = new Map(ids.map((id, index) => [id, index]))
  return data
    .map(toCityStory)
    .sort((a, b) => (position.get(a.id) ?? 0) - (position.get(b.id) ?? 0))
}
