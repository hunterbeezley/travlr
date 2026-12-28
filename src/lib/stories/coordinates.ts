import 'server-only'
import { logger } from '@/lib/logger'
import { isValidPlaceId } from '@/lib/placesRequest'
import type { Coordinates } from './types'

// Google allows Places coordinates to be kept for up to 30 days
const CACHE_SECONDS = 29 * 24 * 60 * 60

interface PlaceLocationResponse {
  location?: { latitude: number; longitude: number }
}

/**
 * Look up where a Google place is. Returns null on any failure: a story is
 * still worth reading when one pin is missing from its map.
 */
export async function getPlaceCoordinates(placeId: string): Promise<Coordinates | null> {
  const apiKey = process.env.GOOGLE_PLACES_API_KEY
  if (!apiKey || !isValidPlaceId(placeId)) return null

  try {
    const response = await fetch(`https://places.googleapis.com/v1/places/${placeId}`, {
      headers: { 'X-Goog-Api-Key': apiKey, 'X-Goog-FieldMask': 'location' },
      next: { revalidate: CACHE_SECONDS },
    })
    if (!response.ok) {
      logger.error('Place location lookup failed:', response.status)
      return null
    }

    const { location } = (await response.json()) as PlaceLocationResponse
    return location ? { lat: location.latitude, lng: location.longitude } : null
  } catch (error) {
    logger.error('Place location lookup failed:', error)
    return null
  }
}
