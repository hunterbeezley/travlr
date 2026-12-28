import 'server-only'
import { cache } from 'react'
import { createClient } from '@supabase/supabase-js'
import { getPlaceCoordinates } from './coordinates'
import { SAMPLE_STORY } from './sample'
import type { Story, StoryChapter, StoryImage } from './types'

const IMAGE_BUCKET = 'travlr-images'

const STORY_COLUMNS = `
  slug, title, intro, city, cover_image_path, cover_image_alt,
  author:users!inner(username, full_name, bio),
  chapters:story_chapters(
    id, sort_order, place_name, neighborhood, body, what_to_get, best_time,
    google_place_id, latitude, longitude,
    media:story_media(sort_order, kind, path, alt)
  )
`

interface MediaRow {
  sort_order: number
  kind: 'image' | 'video'
  path: string
  alt: string
}

interface ChapterRow {
  id: string
  sort_order: number
  place_name: string
  neighborhood: string
  body: string
  what_to_get: string
  best_time: string
  google_place_id: string | null
  latitude: number | null
  longitude: number | null
  media: MediaRow[]
}

interface StoryRow {
  slug: string
  title: string
  intro: string
  city: string
  cover_image_path: string | null
  cover_image_alt: string
  author: { username: string; full_name: string | null; bio: string | null }
  chapters: ChapterRow[]
}

const bySortOrder = (a: { sort_order: number }, b: { sort_order: number }) =>
  a.sort_order - b.sort_order

function toImage(path: string, alt: string): StoryImage {
  const encodedPath = path.split('/').map(encodeURIComponent).join('/')
  return {
    src: `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/${IMAGE_BUCKET}/${encodedPath}`,
    alt,
  }
}

async function toChapter(row: ChapterRow): Promise<StoryChapter> {
  const pinned =
    row.latitude !== null && row.longitude !== null
      ? { lat: row.latitude, lng: row.longitude }
      : null

  return {
    id: row.id,
    placeName: row.place_name,
    neighborhood: row.neighborhood,
    body: row.body,
    whatToGet: row.what_to_get,
    bestTime: row.best_time,
    googlePlaceId: row.google_place_id,
    location: row.google_place_id ? await getPlaceCoordinates(row.google_place_id) : pinned,
    images: row.media
      .filter(item => item.kind === 'image')
      .sort(bySortOrder)
      .map(item => toImage(item.path, item.alt)),
  }
}

/**
 * Load a published story. Returns null if there isn't one, and throws if the
 * database can't be reached so a cached copy of the page is kept.
 *
 * Reads without a session on purpose: this page is public and shared
 * between visitors, so it must never contain a draft.
 */
export const getPublishedStory = cache(
  async (username: string, slug: string): Promise<Story | null> => {
    if (
      process.env.VERCEL_ENV !== 'production' &&
      username === SAMPLE_STORY.author.username &&
      slug === SAMPLE_STORY.slug
    ) {
      return SAMPLE_STORY
    }

    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      { auth: { persistSession: false } }
    )

    const { data, error } = await supabase
      .from('stories')
      .select(STORY_COLUMNS)
      .eq('status', 'published')
      .eq('slug', slug)
      .eq('author.username', username)
      .limit(1)
      .maybeSingle<StoryRow>()

    if (error) throw new Error(`Failed to load story: ${error.message}`)
    if (!data) return null

    return {
      slug: data.slug,
      title: data.title,
      intro: data.intro,
      city: data.city,
      cover: data.cover_image_path ? toImage(data.cover_image_path, data.cover_image_alt) : null,
      author: {
        username: data.author.username,
        name: data.author.full_name || data.author.username,
        bio: data.author.bio,
      },
      chapters: await Promise.all([...data.chapters].sort(bySortOrder).map(toChapter)),
    }
  }
)
