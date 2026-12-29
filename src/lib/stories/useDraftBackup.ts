'use client'

import { useEffect, useRef, useState } from 'react'
import type { StoryDraft } from './draft'

const WRITE_DELAY_MS = 800

export interface Backup {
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

function removeBackup(storyId: string) {
  try {
    localStorage.removeItem(keyFor(storyId))
  } catch {
    // Storage blocked: nothing was kept, so nothing to remove
  }
}

/**
 * Keeps unsaved writing on this device. Phones throw away background tabs
 * without warning, so switching to Instagram mid-sentence shouldn't cost a
 * paragraph. Offers the copy back when the editor opens with it still there.
 *
 * The copy is only deleted after the writer discards it or saves to their
 * account, never just because the editor opened.
 */
export function useDraftBackup(draft: StoryDraft, saved: StoryDraft) {
  const [offer, setOffer] = useState<Backup | null>(null)
  const openedWith = useRef(saved)
  const isDirty = draft !== saved

  // Only on opening: a copy that differs from what the account has
  useEffect(() => {
    const backup = readBackup(saved.id)
    if (!backup) return
    if (JSON.stringify(backup.draft.chapters) === JSON.stringify(saved.chapters) &&
        backup.draft.title === saved.title && backup.draft.intro === saved.intro &&
        backup.draft.coverPath === saved.coverPath && backup.draft.coverAlt === saved.coverAlt) {
      removeBackup(saved.id)
      return
    }
    setOffer(backup)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [saved.id])

  useEffect(() => {
    if (!isDirty) {
      // Saved to the account since opening, so the copy here is no longer needed
      if (saved !== openedWith.current && !offer) removeBackup(saved.id)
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
  }, [draft, saved, isDirty, offer])

  const dismiss = () => {
    // Anything typed since opening is the copy now, so keep writing it
    if (!isDirty) removeBackup(saved.id)
    setOffer(null)
  }

  return { offer, dismiss, clearOffer: () => setOffer(null) }
}
