import 'server-only'
import { CITY_STORY_COLUMNS, toCityStory, type CityStoryRow } from './cityStory'
import { createPublicClient } from './publicClient'
import type { CityStory } from './search'

const MAX_STORIES = 200

/** Published stories in a city, newest first */
export async function getCityStories(
  city: string,
  limit = MAX_STORIES
): Promise<CityStory[]> {
  const { data, error } = await createPublicClient()
    .from('stories')
    .select(CITY_STORY_COLUMNS)
    .eq('status', 'published')
    .eq('city', city)
    .order('published_at', { ascending: false })
    .limit(limit)
    .overrideTypes<CityStoryRow[], { merge: false }>()

  if (error) throw new Error(`Failed to load city stories: ${error.message}`)
  return data.map(toCityStory)
}
