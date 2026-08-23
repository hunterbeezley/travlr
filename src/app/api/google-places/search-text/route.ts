import { logger } from '@/lib/logger'
import { checkRateLimit, RateLimitConfig } from '@/lib/rate-limit'
import { sanitizeString, validateCoordinates, validateNumber } from '@/lib/validation'
import { NextRequest, NextResponse } from 'next/server'

/**
 * Google Places API (New) Text Search Proxy
 *
 * Unlike /nearby (which filters by Places `includedTypes`), this searches by
 * free text - needed for concepts a place *type* can't express, like "vegan"
 * or "pet friendly" (see src/lib/searchConcepts.ts textQuery concepts).
 *
 * Query Parameters:
 * - query: Free-text search query (required, e.g. "vegan restaurant")
 * - lat, lng: Location bias center (required)
 * - radius: Bias radius in meters (default: 15000, max: 50000)
 */
export async function GET(request: NextRequest) {
  try {
    const rateLimitResponse = await checkRateLimit(request, RateLimitConfig.SEARCH)
    if (rateLimitResponse) return rateLimitResponse

    const { searchParams } = new URL(request.url)
    const query = searchParams.get('query')
    const lat = searchParams.get('lat')
    const lng = searchParams.get('lng')
    const radius = searchParams.get('radius') || '15000'

    if (!query || query.trim().length === 0) {
      return NextResponse.json({ error: 'query parameter is required' }, { status: 400 })
    }
    if (query.length > 200) {
      return NextResponse.json({ error: 'query parameter is too long (max 200 characters)' }, { status: 400 })
    }
    if (!lat || !lng) {
      return NextResponse.json({ error: 'lat and lng parameters are required' }, { status: 400 })
    }

    const latNum = parseFloat(lat)
    const lngNum = parseFloat(lng)
    const coordValidation = validateCoordinates(latNum, lngNum)
    if (!coordValidation.valid) {
      return NextResponse.json({ error: coordValidation.error }, { status: 400 })
    }

    const radiusNum = parseFloat(radius)
    const radiusValidation = validateNumber(radiusNum, 1, 50000)
    if (!radiusValidation.valid) {
      return NextResponse.json({ error: 'Invalid radius (must be between 1 and 50000 meters)' }, { status: 400 })
    }

    const apiKey = process.env.GOOGLE_PLACES_API_KEY
    if (!apiKey) {
      logger.error('GOOGLE_PLACES_API_KEY not configured')
      return NextResponse.json({ error: 'Google Places API not configured' }, { status: 500 })
    }

    const sanitizedQuery = sanitizeString(query)
    const googleUrl = 'https://places.googleapis.com/v1/places:searchText'

    const requestBody = {
      textQuery: sanitizedQuery,
      locationBias: {
        circle: {
          center: { latitude: latNum, longitude: lngNum },
          radius: radiusNum
        }
      },
      maxResultCount: 10
    }

    const fieldMask = [
      'places.id',
      'places.displayName',
      'places.types',
      'places.location',
      'places.rating',
      'places.userRatingCount',
      'places.priceLevel',
      'places.businessStatus'
    ].join(',')

    logger.log('🔍 Google Places Text Search:', { query: sanitizedQuery, lat, lng, radius })

    const response = await fetch(googleUrl, {
      method: 'POST',
      headers: {
        'X-Goog-Api-Key': apiKey,
        'X-Goog-FieldMask': fieldMask,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(requestBody)
    })

    const data = await response.json()

    if (!response.ok) {
      logger.error('Google Places API error:', response.status, data)
      return NextResponse.json(
        { error: data.error?.message || 'Failed to search places' },
        { status: response.status }
      )
    }

    const places = (data.places || []).map((place: {
      id: string
      displayName?: { text: string }
      types?: string[]
      location?: { latitude: number; longitude: number }
      rating?: number
      userRatingCount?: number
      priceLevel?: string
      businessStatus?: string
    }) => ({
      place_id: place.id,
      name: place.displayName?.text || 'Unknown',
      types: place.types || [],
      geometry: {
        location: {
          lat: place.location?.latitude || 0,
          lng: place.location?.longitude || 0
        }
      },
      rating: place.rating || 0,
      user_ratings_total: place.userRatingCount || 0,
      price_level: place.priceLevel || null,
      business_status: place.businessStatus || ''
    }))

    logger.log(`✅ Found ${places.length} places for text search`)

    return NextResponse.json({ results: places, status: 'OK' })
  } catch (error) {
    logger.error('Text Search API error:', error)
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
