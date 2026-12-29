import { logger } from '@/lib/logger'
import { supabase } from '@/lib/supabase'
import { LAUNCH_CITY, slugify, type DraftChapter, type StoryDraft } from './draft'

const UNIQUE_VIOLATION = '23505'
const MAX_SLUG_ATTEMPTS = 20

export interface StorySummary {
  id: string
  title: string
  isPublished: boolean
}

interface StoryRow {
  id: string
  slug: string
  title: string
  intro: string
  city: string
  cover_image_path: string | null
  cover_image_alt: string
  status: 'draft' | 'published'
  published_at: string | null
  author: { username: string | null }
  chapters: {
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
    media: { id: string; sort_order: number; path: string; alt: string }[]
  }[]
}

const bySortOrder = (a: { sort_order: number }, b: { sort_order: number }) =>
  a.sort_order - b.sort_order

function fail(action: string, error: { message: string }): never {
  logger.error(`Failed to ${action}:`, error.message)
  throw new Error(`Failed to ${action}`)
}

export async function listStories(userId: string): Promise<StorySummary[]> {
  const { data, error } = await supabase
    .from('stories')
    .select('id, title, status')
    .eq('user_id', userId)
    .order('updated_at', { ascending: false })
  if (error) fail('list stories', error)
  return data.map(row => ({ id: row.id, title: row.title, isPublished: row.status === 'published' }))
}

/** Run a write, adding -2, -3 and so on if the author already uses the slug */
async function withFreeSlug(
  title: string,
  write: (slug: string) => PromiseLike<{ error: { code: string; message: string } | null }>
): Promise<string> {
  const base = slugify(title)
  for (let attempt = 1; attempt <= MAX_SLUG_ATTEMPTS; attempt++) {
    const slug = attempt === 1 ? base : `${base}-${attempt}`
    const { error } = await write(slug)
    if (!error) return slug
    if (error.code !== UNIQUE_VIOLATION) fail('save story link', error)
  }
  throw new Error('No free link for this title')
}

export async function createStory(userId: string, title: string): Promise<string> {
  const id = crypto.randomUUID()
  await withFreeSlug(title, slug =>
    supabase
      .from('stories')
      .insert({ id, user_id: userId, slug, title: title.trim(), city: LAUNCH_CITY.name })
  )
  return id
}

/** Load one of the author's own stories. Returns null if they don't have it. */
export async function loadDraft(storyId: string, userId: string): Promise<StoryDraft | null> {
  const { data, error } = await supabase
    .from('stories')
    .select(`
      id, slug, title, intro, city, cover_image_path, cover_image_alt, status, published_at,
      author:users!stories_user_id_fkey!inner(username),
      chapters:story_chapters(
        id, sort_order, place_name, neighborhood, body, what_to_get, best_time,
        google_place_id, latitude, longitude,
        media:story_media(id, sort_order, path, alt)
      )
    `)
    .eq('id', storyId)
    .eq('user_id', userId)
    .limit(1)
    .maybeSingle<StoryRow>()
  if (error) fail('load story', error)
  if (!data) return null

  return {
    id: data.id,
    slug: data.slug,
    username: data.author.username,
    title: data.title,
    intro: data.intro,
    city: data.city,
    coverPath: data.cover_image_path,
    coverAlt: data.cover_image_alt,
    publishedAt: data.published_at,
    isPublished: data.status === 'published',
    chapters: [...data.chapters].sort(bySortOrder).map(chapter => ({
      id: chapter.id,
      placeName: chapter.place_name,
      neighborhood: chapter.neighborhood,
      body: chapter.body,
      whatToGet: chapter.what_to_get,
      bestTime: chapter.best_time,
      googlePlaceId: chapter.google_place_id,
      latitude: chapter.latitude,
      longitude: chapter.longitude,
      photos: [...chapter.media].sort(bySortOrder).map(({ id, path, alt }) => ({ id, path, alt })),
    })),
  }
}

const getPhotos = (chapters: DraftChapter[]) => chapters.flatMap(chapter => chapter.photos)

/**
 * Save the whole story. `saved` is the last version known to be stored, used
 * to work out what was removed. Every step can be repeated safely, so after
 * a dropped connection the author can simply save again.
 */
export async function saveDraft(draft: StoryDraft, saved: StoryDraft): Promise<void> {
  const chapterIds = new Set(draft.chapters.map(chapter => chapter.id))
  const removedChapters = saved.chapters.filter(({ id }) => !chapterIds.has(id)).map(({ id }) => id)
  const photoIds = new Set(getPhotos(draft.chapters).map(photo => photo.id))
  const removedPhotos = getPhotos(saved.chapters).filter(({ id }) => !photoIds.has(id)).map(({ id }) => id)

  const { data: updated, error: storyError } = await supabase
    .from('stories')
    .update({
      title: draft.title.trim(),
      intro: draft.intro.trim(),
      cover_image_path: draft.coverPath,
      cover_image_alt: draft.coverAlt.trim(),
    })
    .eq('id', draft.id)
    .select('id')
  if (storyError) fail('save story', storyError)
  // Row-level security turns an expired session into an update of nothing
  if (updated.length === 0) fail('save story', { message: 'no matching story' })

  if (removedChapters.length > 0) {
    const { error } = await supabase.from('story_chapters').delete().in('id', removedChapters)
    if (error) fail('remove places', error)
  }

  if (draft.chapters.length > 0) {
    const { error } = await supabase.from('story_chapters').upsert(
      draft.chapters.map((chapter, index) => ({
        id: chapter.id,
        story_id: draft.id,
        sort_order: index,
        place_name: chapter.placeName.trim(),
        neighborhood: chapter.neighborhood.trim(),
        body: chapter.body.trim(),
        what_to_get: chapter.whatToGet.trim(),
        best_time: chapter.bestTime.trim(),
        google_place_id: chapter.googlePlaceId,
        latitude: chapter.latitude,
        longitude: chapter.longitude,
      }))
    )
    if (error) fail('save places', error)
  }

  if (removedPhotos.length > 0) {
    const { error } = await supabase.from('story_media').delete().in('id', removedPhotos)
    if (error) fail('remove photos', error)
  }

  const media = draft.chapters.flatMap(chapter =>
    chapter.photos.map((photo, index) => ({
      id: photo.id,
      chapter_id: chapter.id,
      sort_order: index,
      path: photo.path,
      alt: photo.alt.trim(),
    }))
  )
  if (media.length > 0) {
    const { error } = await supabase.from('story_media').upsert(media)
    if (error) fail('save photos', error)
  }
}

/** Publish a story that has been saved. Returns its slug and publish date. */
export async function publishStory(
  draft: StoryDraft
): Promise<{ slug: string; publishedAt: string }> {
  // Links people already have must keep working, so only a first publish
  // picks up the current title
  if (draft.publishedAt) {
    const { error } = await supabase.from('stories').update({ status: 'published' }).eq('id', draft.id)
    if (error) fail('publish story', error)
    return { slug: draft.slug, publishedAt: draft.publishedAt }
  }

  const publishedAt = new Date().toISOString()
  const slug = await withFreeSlug(draft.title, candidate =>
    supabase
      .from('stories')
      .update({ status: 'published', published_at: publishedAt, slug: candidate })
      .eq('id', draft.id)
  )
  return { slug, publishedAt }
}

export async function unpublishStory(storyId: string): Promise<void> {
  const { error } = await supabase.from('stories').update({ status: 'draft' }).eq('id', storyId)
  if (error) fail('unpublish story', error)
}

export async function deleteStory(storyId: string): Promise<void> {
  const { error } = await supabase.from('stories').delete().eq('id', storyId)
  if (error) fail('delete story', error)
}

export function getPhotoPaths(draft: StoryDraft): string[] {
  const paths = getPhotos(draft.chapters).map(photo => photo.path)
  return draft.coverPath ? [draft.coverPath, ...paths] : paths
}
