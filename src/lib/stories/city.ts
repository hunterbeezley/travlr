import 'server-only'
import { createPublicClient, toImage } from './publicClient'
import type { CityStory } from './search'

const MAX_STORIES = 200

interface CityStoryRow {
  id: string
  slug: string
  title: string
  intro: string
  cover_image_path: string | null
  cover_image_alt: string
  author: { username: string; full_name: string | null }
  chapters: {
    id: string
    sort_order: number
    place_name: string
    neighborhood: string
    body: string
    what_to_get: string
    google_place_id: string | null
    media: { sort_order: number; kind: 'image' | 'video'; path: string; alt: string }[]
  }[]
}

const bySortOrder = (a: { sort_order: number }, b: { sort_order: number }) =>
  a.sort_order - b.sort_order

function toCityStory(row: CityStoryRow): CityStory {
  const chapters = [...row.chapters].sort(bySortOrder)
  const firstPhoto = chapters
    .flatMap(chapter => [...chapter.media].sort(bySortOrder))
    .find(item => item.kind === 'image')

  let image = null
  if (row.cover_image_path) image = toImage(row.cover_image_path, row.cover_image_alt)
  else if (firstPhoto) image = toImage(firstPhoto.path, firstPhoto.alt)

  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    intro: row.intro,
    image,
    username: row.author.username,
    authorName: row.author.full_name || row.author.username,
    places: chapters.map(chapter => ({
      id: chapter.id,
      name: chapter.place_name,
      neighborhood: chapter.neighborhood,
      notes: `${chapter.body} ${chapter.what_to_get}`.trim(),
      googlePlaceId: chapter.google_place_id,
    })),
  }
}

/** Published stories in a city, newest first */
export async function getCityStories(
  city: string,
  limit = MAX_STORIES
): Promise<CityStory[]> {
  const { data, error } = await createPublicClient()
    .from('stories')
    .select(`
      id, slug, title, intro, cover_image_path, cover_image_alt,
      author:users!inner(username, full_name),
      chapters:story_chapters(
        id, sort_order, place_name, neighborhood, body, what_to_get, google_place_id,
        media:story_media(sort_order, kind, path, alt)
      )
    `)
    .eq('status', 'published')
    .eq('city', city)
    .order('published_at', { ascending: false })
    .limit(limit)
    .overrideTypes<CityStoryRow[], { merge: false }>()

  if (error) throw new Error(`Failed to load city stories: ${error.message}`)
  return data.map(toCityStory)
}
