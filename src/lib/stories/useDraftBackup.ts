'use client'

import { useEffect, useState } from 'react'
import type { StoryDraft } from './draft'

const WRITE_DELAY_MS = 800

interface Backup {
  draft: StoryDraft
  savedAt: number
}

const keyFor = (storyId: string) => `travlr:draft:${storyId}`

function readBackup(storyId: string): Backup | null {
  try {
    const raw = localStorage.getItem(keyFor(storyId))
    return raw ? (JSON.parse(raw) as Backup) : null
  } catch {
    return null
  }
}

/**
 * Keeps unsaved writing on this device. Phones throw away background tabs
 * without warning, so switching to Instagram mid-sentence shouldn't cost a
 * paragraph. Offers the copy back when the editor opens with it still there.
 */
export function useDraftBackup(draft: StoryDraft, saved: StoryDraft) {
  const [offer, setOffer] = useState<Backup | null>(null)
  const isDirty = draft !== saved

  // Only on opening: an older copy that differs from what the server has
  useEffect(() => {
    const backup = readBackup(saved.id)
    if (backup && JSON.stringify(backup.draft) !== JSON.stringify(saved)) setOffer(backup)
    else if (backup) localStorage.removeItem(keyFor(saved.id))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [saved.id])

  useEffect(() => {
    if (!isDirty) {
      // Saved to the account, so the copy here is no longer needed
      if (!offer) localStorage.removeItem(keyFor(saved.id))
      return
    }
    const timer = setTimeout(() => {
      try {
        localStorage.setItem(keyFor(draft.id), JSON.stringify({ draft, savedAt: Date.now() }))
      } catch {
        // Storage full or blocked: the warning on leaving still applies
      }
    }, WRITE_DELAY_MS)
    return () => clearTimeout(timer)
  }, [draft, saved.id, isDirty, offer])

  const dismiss = () => {
    localStorage.removeItem(keyFor(saved.id))
    setOffer(null)
  }

  return { offer, dismiss, clearOffer: () => setOffer(null) }
}
