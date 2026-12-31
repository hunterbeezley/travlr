import { logger } from '@/lib/logger'
import { supabase } from '@/lib/supabase'
import { CITY_STORY_COLUMNS, toCityStory, type CityStoryRow } from './cityStory'
import type { CityStory } from './search'

// The IDs go in the address of the next request, which has a length limit
const MAX_FOLLOWED = 100

/** The newest published stories by people this person follows */
export async function loadFollowedStories(userId: string, limit: number): Promise<CityStory[]> {
  const { data: follows, error: followsError } = await supabase
    .from('user_follows')
    .select('following_id')
    .eq('follower_id', userId)
    .order('created_at', { ascending: false })
    .limit(MAX_FOLLOWED)
    .overrideTypes<{ following_id: string }[], { merge: false }>()
  if (followsError) {
    logger.error('Failed to load follows:', followsError.message)
    throw new Error('Failed to load follows')
  }
  if (follows.length === 0) return []

  const { data, error } = await supabase
    .from('stories')
    .select(CITY_STORY_COLUMNS)
    .in('user_id', follows.map(follow => follow.following_id))
    .eq('status', 'published')
    .order('published_at', { ascending: false })
    .limit(limit)
    .overrideTypes<CityStoryRow[], { merge: false }>()
  if (error) {
    logger.error('Failed to load followed stories:', error.message)
    throw new Error('Failed to load followed stories')
  }
  return data.map(toCityStory)
}
