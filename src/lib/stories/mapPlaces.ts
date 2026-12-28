import type { CityPlace, CityStory } from './search'
import type { Coordinates } from './types'

export interface MapStory extends CityStory {
  isMine: boolean
  isPublished: boolean
}

export type Locations = Record<string, Coordinates>

export interface Mention {
  place: CityPlace
  story: MapStory
}

/** One pin. The same place in several stories is one pin with several mentions. */
export interface MapPlace {
  googlePlaceId: string
  name: string
  location: Coordinates
  isMine: boolean
  mentions: Mention[]
}

export function getMentions(stories: MapStory[], googlePlaceId: string): Mention[] {
  return stories.flatMap(story =>
    story.places
      .filter(place => place.googlePlaceId === googlePlaceId)
      .map(place => ({ place, story }))
  )
}

export function getMapPlaces(stories: MapStory[], locations: Locations): MapPlace[] {
  const places = new Map<string, MapPlace>()
  for (const story of stories) {
    for (const { googlePlaceId, name } of story.places) {
      if (!googlePlaceId || places.has(googlePlaceId)) continue
      const location = locations[googlePlaceId]
      if (!location) continue

      const mentions = getMentions(stories, googlePlaceId)
      places.set(googlePlaceId, {
        googlePlaceId,
        name,
        location,
        mentions,
        isMine: mentions.some(mention => mention.story.isMine),
      })
    }
  }
  return [...places.values()]
}
