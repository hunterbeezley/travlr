import { LAUNCH_CITY } from './draft'
import type { Coordinates } from './types'

interface MapsTarget {
  placeName: string
  googlePlaceId: string | null
  location?: Coordinates | null
}

/** Google's documented link format. Needs no API key and opens the app on phones. */
export function getMapsUrl(target: MapsTarget, city: string): string | null {
  const params = new URLSearchParams({ api: '1' })
  if (target.googlePlaceId) {
    params.set('query', `${target.placeName}, ${city}`)
    params.set('query_place_id', target.googlePlaceId)
  } else if (target.location) {
    params.set('query', `${target.location.lat},${target.location.lng}`)
  } else {
    return null
  }
  return `https://www.google.com/maps/search/?${params.toString()}`
}

/** A writer's page, with all their published stories */
export function getCreatorPath(username: string): string {
  return `/s/${encodeURIComponent(username)}`
}

export function getStoryPath(username: string, slug: string): string {
  return `${getCreatorPath(username)}/${slug}`
}

/** Link to one place within a story */
export function getChapterAnchor(chapterId: string): string {
  return `place-${chapterId}`
}

/** Null for a city that doesn't have a page yet */
export function getCityPath(city: string): string | null {
  return city === LAUNCH_CITY.name ? `/city/${LAUNCH_CITY.slug}` : null
}

/** The editor for one of your own stories */
export function getEditPath(storyId: string): string {
  return `/write/${encodeURIComponent(storyId)}`
}
