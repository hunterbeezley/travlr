/** Saves made without an account. They stay in this browser. */
const KEY = 'travlr-saved-stories'

export function getDeviceSaves(): string[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]')
    return Array.isArray(value) ? value.filter(id => typeof id === 'string') : []
  } catch {
    return []
  }
}

/** Newest first. Throws when the browser blocks storage. */
export function setDeviceSaves(ids: string[]): void {
  if (ids.length === 0) localStorage.removeItem(KEY)
  else localStorage.setItem(KEY, JSON.stringify(ids))
}

/**
 * Whether this browser looks signed in. Lets signed-out readers skip
 * downloading the database client just to see a Save button.
 */
export function mayBeSignedIn(): boolean {
  try {
    return Object.keys(localStorage).some(key => /^sb-.+-auth-token$/.test(key))
  } catch {
    return false
  }
}
