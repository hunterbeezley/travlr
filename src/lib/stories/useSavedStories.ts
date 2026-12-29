import { useEffect, useSyncExternalStore } from 'react'
import { getDeviceSaves, mayBeSignedIn, setDeviceSaves } from './savedOnDevice'

interface SavedState {
  status: 'loading' | 'ready' | 'failed'
  /** Newest first */
  ids: string[]
  isSignedIn: boolean
}

// Shared by every Save button on the page, so they always agree
const INITIAL: SavedState = { status: 'loading', ids: [], isSignedIn: false }
let state = INITIAL
let userId: string | null = null
let loading: Promise<SavedState['status']> | null = null
const listeners = new Set<() => void>()

function update(next: Partial<SavedState>) {
  state = { ...state, ...next }
  listeners.forEach(listener => listener())
}

async function load(): Promise<SavedState['status']> {
  try {
    if (mayBeSignedIn()) {
      const api = await import('./savedApi')
      userId = await api.getSignedInUserId()
      if (userId) {
        update({ status: 'ready', ids: await api.loadSavedIds(userId), isSignedIn: true })
        return 'ready'
      }
    }
    update({ status: 'ready', ids: getDeviceSaves(), isSignedIn: false })
    return 'ready'
  } catch {
    loading = null
    update({ status: 'failed', isSignedIn: userId !== null })
    return 'failed'
  }
}

function withStory(ids: string[], storyId: string, isSaved: boolean): string[] {
  const others = ids.filter(id => id !== storyId)
  return isSaved ? [storyId, ...others] : others
}

/** Shows the change at once, and undoes it if it can't be stored */
async function setSaved(storyId: string, isSaved: boolean): Promise<void> {
  // Also tries again if loading failed earlier
  loading ??= load()
  if ((await loading) === 'failed') throw new Error('Saved stories are unavailable')
  update({ ids: withStory(state.ids, storyId, isSaved) })
  try {
    if (userId) await (await import('./savedApi')).storeSave(userId, storyId, isSaved)
    // Read again in case another tab saved something
    else setDeviceSaves(withStory(getDeviceSaves(), storyId, isSaved))
  } catch (error) {
    update({ ids: withStory(state.ids, storyId, !isSaved) })
    throw error
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function useSavedStories() {
  const current = useSyncExternalStore(subscribe, () => state, () => INITIAL)
  useEffect(() => {
    loading ??= load()
  }, [])
  return { ...current, setSaved }
}
