import type { Metadata } from 'next'
import { unstable_cache } from 'next/cache'
import { connection } from 'next/server'
import StoriesMap from '@/components/story/map/StoriesMap'
import { logger } from '@/lib/logger'
import { getCityStories } from '@/lib/stories/city'
import { getPlaceCoordinates } from '@/lib/stories/coordinates'
import { LAUNCH_CITY } from '@/lib/stories/draft'
import type { Locations, MapStory } from '@/lib/stories/mapPlaces'

export const metadata: Metadata = {
  title: `${LAUNCH_CITY.name} map | Travlr`,
  description: `Places in ${LAUNCH_CITY.name} from stories by people who know the city.`,
}

// More than are shown, because the reader's own stories are taken out
const MAX_STORIES = 12

const getMapStories = unstable_cache(
  async (): Promise<MapStory[]> => {
    const stories = await getCityStories(LAUNCH_CITY.name, MAX_STORIES)
    return stories.map(story => ({ ...story, isMine: false, isPublished: true }))
  },
  ['map-stories'],
  { revalidate: 60 }
)

/**
 * Keep this out of the cache above. Each location is cached for weeks by
 * itself, but inside another cache it would be looked up, and paid for,
 * every time that one refreshes.
 */
async function getLocations(stories: MapStory[]): Promise<Locations> {
  const placeIds = stories.flatMap(story => story.places.map(place => place.googlePlaceId))
  const locations: Locations = {}
  await Promise.all(
    [...new Set(placeIds)].map(async id => {
      const location = id && (await getPlaceCoordinates(id))
      if (location) locations[id] = location
    })
  )
  return locations
}

export default async function MapPage() {
  // Render per visit, so a build never depends on the database
  await connection()

  // Place search and the reader's own stories are still useful without these
  const stories = await getMapStories().catch((error: unknown): MapStory[] => {
    logger.error('Failed to load map stories:', error)
    return []
  })
  return <StoriesMap publicStories={stories} publicLocations={await getLocations(stories)} />
}
