import { NextRequest, NextResponse } from 'next/server'
import { isValidPlaceId } from '@/lib/placesRequest'
import { checkRateLimit, RateLimitConfig } from '@/lib/rate-limit'
import { getPlaceCoordinates } from '@/lib/stories/coordinates'
import type { Coordinates } from '@/lib/stories/types'

const MAX_IDS = 25

/**
 * Where Google places are, for a signed-in author's own map. Drafts can't
 * be loaded on the server, so the browser sends the place IDs.
 *
 * Query Parameters:
 * - ids: Comma-separated Google place IDs, up to 25
 */
export async function GET(request: NextRequest) {
  const rateLimitResponse = checkRateLimit(request, RateLimitConfig.SEARCH)
  if (rateLimitResponse) return rateLimitResponse

  const ids = [...new Set((request.nextUrl.searchParams.get('ids') ?? '').split(',').filter(Boolean))]
  if (ids.length === 0 || ids.length > MAX_IDS || !ids.every(isValidPlaceId)) {
    return NextResponse.json({ error: `Send 1 to ${MAX_IDS} place IDs` }, { status: 400 })
  }

  const found = await Promise.all(ids.map(async id => [id, await getPlaceCoordinates(id)] as const))
  const locations: Record<string, Coordinates> = {}
  for (const [id, location] of found) {
    if (location) locations[id] = location
  }
  return NextResponse.json({ locations })
}
