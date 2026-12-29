import { logger } from '@/lib/logger'
import { supabase } from '@/lib/supabase'
import { LIMITS } from './draft'
import type { Locations, MapStory } from './mapPlaces'
import type { GooglePlace } from './usePlaceSearch'

const LOCATIONS_PER_REQUEST = 25

interface MyStoryRow {
  id: string
  slug: string
  title: string
  intro: string
  status: 'draft' | 'published'
  author: { username: string | null; full_name: string | null }
  chapters: {
    id: string
    sort_order: number
    place_name: string
    neighborhood: string
    body: string
    what_to_get: string
    google_place_id: string | null
  }[]
}

/** The signed-in author's own stories, drafts included */
export async function loadMyStories(userId: string): Promise<MapStory[]> {
  const { data, error } = await supabase
    .from('stories')
    .select(`
      id, slug, title, intro, status,
      author:users!stories_user_id_fkey!inner(username, full_name),
      chapters:story_chapters(
        id, sort_order, place_name, neighborhood, body, what_to_get, google_place_id
      )
    `)
    .eq('user_id', userId)
    .order('updated_at', { ascending: false })
    .overrideTypes<MyStoryRow[], { merge: false }>()
  if (error) {
    logger.error('Failed to load own stories:', error.message)
    throw new Error('Failed to load own stories')
  }

  return data.map(row => ({
    id: row.id,
    slug: row.slug,
    title: row.title,
    intro: row.intro,
    image: null,
    username: row.author.username ?? '',
    authorName: row.author.full_name || row.author.username || '',
    isMine: true,
    isPublished: row.status === 'published',
    places: [...row.chapters]
      .sort((a, b) => a.sort_order - b.sort_order)
      .map(chapter => ({
        id: chapter.id,
        name: chapter.place_name,
        neighborhood: chapter.neighborhood,
        notes: `${chapter.body} ${chapter.what_to_get}`.trim(),
        googlePlaceId: chapter.google_place_id,
      })),
  }))
}

/** Places that can't be found are left out rather than failing the rest */
export async function loadLocations(placeIds: string[]): Promise<Locations> {
  const batches: string[][] = []
  for (let start = 0; start < placeIds.length; start += LOCATIONS_PER_REQUEST) {
    batches.push(placeIds.slice(start, start + LOCATIONS_PER_REQUEST))
  }

  const results = await Promise.all(
    batches.map(async (ids): Promise<Locations> => {
      try {
        const response = await fetch(`/api/google-places/locations?ids=${ids.join(',')}`)
        if (!response.ok) throw new Error(`Locations returned ${response.status}`)
        return ((await response.json()) as { locations: Locations }).locations
      } catch (error) {
        logger.error('Failed to load locations:', error)
        return {}
      }
    })
  )
  return Object.assign({}, ...results)
}

/** Name and address of a place tapped on the map */
export async function loadPlace(placeId: string): Promise<GooglePlace> {
  const response = await fetch(`/api/google-places/details?place_id=${placeId}`)
  if (!response.ok) throw new Error(`Place details returned ${response.status}`)
  const place = (await response.json()) as GooglePlace
  if (!place.name) throw new Error('Place has no name')
  return place
}

/** Add a place to the end of one of the author's stories */
export async function addPlaceToStory(storyId: string, place: Pick<GooglePlace, 'id' | 'name'>) {
  const { data: last, error: readError } = await supabase
    .from('story_chapters')
    .select('sort_order')
    .eq('story_id', storyId)
    .order('sort_order', { ascending: false })
    .limit(1)
    .maybeSingle<{ sort_order: number }>()
  const { error } = readError
    ? { error: readError }
    : await supabase.from('story_chapters').insert({
        story_id: storyId,
        sort_order: last ? last.sort_order + 1 : 0,
        place_name: place.name.slice(0, LIMITS.placeName),
        google_place_id: place.id,
      })
  if (error) {
    logger.error('Failed to add place:', error.message)
    throw new Error('Failed to add place')
  }
}
