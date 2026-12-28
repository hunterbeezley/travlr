import type { StoryImage } from './types'

export interface CityPlace {
  id: string
  name: string
  neighborhood: string
  /** What the author wrote about it, for matching only */
  notes: string
  googlePlaceId: string | null
}

export interface CityStory {
  id: string
  slug: string
  title: string
  intro: string
  image: StoryImage | null
  username: string
  authorName: string
  places: CityPlace[]
}

export interface PlaceResult {
  key: string
  name: string
  neighborhood: string
  mentions: { chapterId: string; story: CityStory }[]
}

export interface SearchResults {
  places: PlaceResult[]
  stories: CityStory[]
}

/** Ignore case, accents and apostrophes, so "ottos cafe" finds "Otto's Café" */
function normalize(text: string): string {
  return text
    .normalize('NFKD')
    .replace(/[\u0300-\u036f'’]/g, '')
    .toLowerCase()
}

/**
 * Score how well text matches: 0 when any word is missing, more when the
 * match is in the name, most when the name starts with the search.
 */
function score(words: string[], name: string, details: string): number {
  const title = normalize(name)
  const everything = `${title} ${normalize(details)}`
  if (!words.every(word => everything.includes(word))) return 0
  if (title.startsWith(words.join(' '))) return 3
  return words.every(word => title.includes(word)) ? 2 : 1
}

function rank<T>(items: { item: T; score: number }[]): T[] {
  return items
    .filter(entry => entry.score > 0)
    .sort((a, b) => b.score - a.score)
    .map(entry => entry.item)
}

export function searchCity(stories: CityStory[], query: string): SearchResults {
  const words = normalize(query).split(/\s+/).filter(Boolean)
  if (words.length === 0) return { places: [], stories: [] }

  // The same place in several stories is one result with several mentions
  const places = new Map<string, { item: PlaceResult; score: number }>()
  for (const story of stories) {
    for (const place of story.places) {
      // The title says what kind of place it is when the notes don't
      const details = `${place.neighborhood} ${place.notes} ${story.title}`
      const placeScore = score(words, place.name, details)
      if (placeScore === 0) continue

      const key = place.googlePlaceId ?? place.id
      const existing = places.get(key)
      const mention = { chapterId: place.id, story }
      if (existing) {
        existing.item.mentions.push(mention)
        existing.score = Math.max(existing.score, placeScore)
      } else {
        const { name, neighborhood } = place
        places.set(key, { item: { key, name, neighborhood, mentions: [mention] }, score: placeScore })
      }
    }
  }

  return {
    places: rank([...places.values()]),
    stories: rank(
      stories.map(story => ({
        item: story,
        score: score(
          words,
          story.title,
          [story.intro, story.authorName, ...story.places.map(place => place.name)].join(' ')
        ),
      }))
    ),
  }
}
