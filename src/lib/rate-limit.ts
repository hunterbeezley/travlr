/**
 * Fixed-window rate limiting, keyed by client IP and bucket.
 *
 * Counts live in memory, so each serverless instance keeps its own. This
 * stops a single noisy client but is not a hard spending cap - that comes
 * from the quotas set in Google Cloud.
 */
interface RateLimitRule {
  bucket: string
  limit: number
  windowMs: number
}

interface RateLimitWindow {
  count: number
  resetAt: number
}

const MINUTE_MS = 60_000
const MAX_TRACKED_WINDOWS = 10_000

export const RateLimitConfig = {
  // Feedback submissions: 5 per 15 minutes
  FEEDBACK: { bucket: 'feedback', limit: 5, windowMs: 15 * MINUTE_MS },
  // Place search and lookups: 60 per minute. One typed search can make two
  // requests (autocomplete plus a concept search).
  SEARCH: { bucket: 'search', limit: 60, windowMs: MINUTE_MS },
  // Place photos: 120 per minute. Separate from search because a single
  // screen can load many images at once.
  PHOTO: { bucket: 'photo', limit: 120, windowMs: MINUTE_MS },
} as const satisfies Record<string, RateLimitRule>

const windows = new Map<string, RateLimitWindow>()

function removeExpired(now: number) {
  for (const [key, window] of windows) {
    if (window.resetAt <= now) windows.delete(key)
  }
}

/**
 * Count a request. Returns 0 if it is allowed, otherwise the number of
 * milliseconds until the client may try again.
 */
export function consume(identifier: string, rule: RateLimitRule, now = Date.now()): number {
  const key = `${rule.bucket}:${identifier}`
  const current = windows.get(key)

  if (!current || current.resetAt <= now) {
    if (windows.size >= MAX_TRACKED_WINDOWS) removeExpired(now)
    windows.set(key, { count: 1, resetAt: now + rule.windowMs })
    return 0
  }

  if (current.count >= rule.limit) return current.resetAt - now

  current.count += 1
  return 0
}

/**
 * Get the client IP address from a request
 */
export function getClientIp(request: Request): string {
  const forwardedFor = request.headers.get('x-forwarded-for')
  if (forwardedFor) return forwardedFor.split(',')[0].trim()

  return request.headers.get('x-real-ip') ?? 'unknown'
}

/**
 * Returns a 429 response if the client is over the limit, otherwise null
 */
export function checkRateLimit(request: Request, rule: RateLimitRule): Response | null {
  const retryAfterMs = consume(getClientIp(request), rule)
  if (retryAfterMs === 0) return null

  return Response.json(
    { error: 'Too many requests', message: 'Please try again later' },
    { status: 429, headers: { 'Retry-After': String(Math.ceil(retryAfterMs / 1000)) } }
  )
}
