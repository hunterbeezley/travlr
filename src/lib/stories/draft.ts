/** The shape the editor works with, and the rules for turning it into a story */

export interface DraftPhoto {
  id: string
  path: string
  alt: string
}

export interface DraftChapter {
  id: string
  placeName: string
  neighborhood: string
  body: string
  whatToGet: string
  bestTime: string
  googlePlaceId: string | null
  latitude: number | null
  longitude: number | null
  photos: DraftPhoto[]
}

export interface StoryDraft {
  id: string
  slug: string
  username: string | null
  title: string
  intro: string
  city: string
  coverPath: string | null
  coverAlt: string
  publishedAt: string | null
  isPublished: boolean
  chapters: DraftChapter[]
}

/** Match the limits enforced by the database */
export const LIMITS = {
  title: 80,
  intro: 500,
  placeName: 120,
  neighborhood: 80,
  body: 2000,
  detail: 120,
  alt: 200,
  photosPerPlace: 6,
} as const

// Portland is the only city open to authors for now
export const LAUNCH_CITY = { name: 'Portland', slug: 'portland', center: '45.5231,-122.6765' } as const

export function slugify(title: string): string {
  const slug = title
    .normalize('NFKD')
    .replace(/[\u0300-\u036f'’]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .slice(0, 60)
    .replace(/^-+|-+$/g, '')
  return slug || 'story'
}

export function createChapter(placeId: string, placeName: string): DraftChapter {
  return {
    id: crypto.randomUUID(),
    placeName: placeName.slice(0, LIMITS.placeName),
    neighborhood: '',
    body: '',
    whatToGet: '',
    bestTime: '',
    googlePlaceId: placeId,
    latitude: null,
    longitude: null,
    photos: [],
  }
}

/** Returns what's stopping a save, or null when it can go ahead */
export function getSaveProblem(draft: StoryDraft): string | null {
  if (!draft.title.trim()) return 'Give your story a title first.'
  // A published story with no places would be a cover and nothing else
  if (draft.isPublished && draft.chapters.length === 0) {
    return 'A published story needs at least one place. Add one, or unpublish first.'
  }
  const unnamed = draft.chapters.findIndex(chapter => !chapter.placeName.trim())
  if (unnamed >= 0) return `Add a name for place ${unnamed + 1}.`
  return null
}

/** Photos still waiting for a description, for people who can't see them */
export function countMissingAlt(draft: StoryDraft): number {
  const cover = draft.coverPath && !draft.coverAlt.trim() ? 1 : 0
  return cover + draft.chapters.flatMap(chapter => chapter.photos).filter(photo => !photo.alt.trim()).length
}

export function getPublishProblem(draft: StoryDraft): string | null {
  if (!draft.username) return 'Pick a username at the top of this page before you publish.'
  if (draft.chapters.length === 0) return 'Add at least one place before you publish.'
  return getSaveProblem(draft)
}
