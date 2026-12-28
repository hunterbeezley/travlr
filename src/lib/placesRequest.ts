/**
 * Validation for identifiers forwarded to the Google Places API.
 */

const PLACE_ID_PATTERN = /^[A-Za-z0-9_-]{1,300}$/
const SESSION_TOKEN_PATTERN = /^[A-Za-z0-9_-]{1,36}$/

export function isValidPlaceId(value: string): boolean {
  return PLACE_ID_PATTERN.test(value)
}

/**
 * Session tokens group a user's keystrokes and the lookup that follows, so
 * Google bills them together. A malformed token is dropped, not rejected:
 * the request still works without one.
 */
export function parseSessionToken(value: string | null): string | null {
  return value && SESSION_TOKEN_PATTERN.test(value) ? value : null
}
