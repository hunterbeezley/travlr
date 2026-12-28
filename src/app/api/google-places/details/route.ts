import { NextRequest, NextResponse } from 'next/server'
import { logger } from '@/lib/logger'
import { isValidPlaceId } from '@/lib/placesRequest'
import { checkRateLimit, RateLimitConfig } from '@/lib/rate-limit'

interface PlaceResponse {
  displayName?: { text: string }
  formattedAddress?: string
}

/**
 * Name and address of a Google place. Ratings, hours and photos cost
 * several times more per lookup, so visitors get those from the
 * "Google Maps" link instead.
 *
 * Query Parameters:
 * - place_id: Google place ID (required)
 */
export async function GET(request: NextRequest) {
  const rateLimitResponse = checkRateLimit(request, RateLimitConfig.SEARCH)
  if (rateLimitResponse) return rateLimitResponse

  const placeId = request.nextUrl.searchParams.get('place_id') ?? ''
  if (!isValidPlaceId(placeId)) {
    return NextResponse.json({ error: 'Invalid place_id' }, { status: 400 })
  }

  const apiKey = process.env.GOOGLE_PLACES_API_KEY
  if (!apiKey) {
    logger.error('GOOGLE_PLACES_API_KEY not configured')
    return NextResponse.json({ error: 'Google Places API not configured' }, { status: 500 })
  }

  try {
    const response = await fetch(`https://places.googleapis.com/v1/places/${placeId}`, {
      headers: { 'X-Goog-Api-Key': apiKey, 'X-Goog-FieldMask': 'displayName,formattedAddress' },
    })
    if (!response.ok) {
      logger.error('Place details lookup failed:', response.status)
      return NextResponse.json({ error: 'Place not found' }, { status: 502 })
    }

    const place = (await response.json()) as PlaceResponse
    return NextResponse.json({
      id: placeId,
      name: place.displayName?.text ?? '',
      address: place.formattedAddress ?? '',
    })
  } catch (error) {
    logger.error('Place details lookup failed:', error)
    return NextResponse.json({ error: 'Place lookup failed' }, { status: 502 })
  }
}
