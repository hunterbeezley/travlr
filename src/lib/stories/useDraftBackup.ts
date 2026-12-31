'use client'

import { useEffect, useState } from 'react'
import type { StoryDraft } from './draft'

const WRITE_DELAY_MS = 800

export interface Backup {
  draft: StoryDraft
  savedAt: number
}

const keyFor = (storyId: string) => `travlr:draft:${storyId}`

/** Oldest first */
function readBackups(storyId: string): Backup[] {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(keyFor(storyId)) ?? '[]')
    // Devices may still hold a single copy, from before several were kept
    return (Array.isArray(stored) ? stored : [stored]) as Backup[]
  } catch {
    return []
  }
}

function writeBackups(storyId: string, backups: Backup[]) {
  try {
    if (backups.length === 0) localStorage.removeItem(keyFor(storyId))
    else localStorage.setItem(keyFor(storyId), JSON.stringify(backups))
  } catch {
    // Storage full or blocked: the warning on leaving still applies
  }
}

function hasSameWriting(a: StoryDraft, b: StoryDraft): boolean {
  return (
    JSON.stringify(a.chapters) === JSON.stringify(b.chapters) &&
    a.title === b.title &&
    a.intro === b.intro &&
    a.coverPath === b.coverPath &&
    a.coverAlt === b.coverAlt
  )
}

/**
 * Keeps unsaved writing on this device. Phones throw away background tabs
 * without warning, so switching to Instagram mid-sentence shouldn't cost a
 * paragraph. Offers the copy back when the editor opens with it still there.
 *
 * Someone may start typing before they answer the offer, so an earlier copy
 * is kept next to the new one until they bring it back or discard it.
 */
export function useDraftBackup(draft: StoryDraft, saved: StoryDraft) {
  // Copies waiting for an answer, oldest first. Null until they've been read,
  // so opening the editor never deletes them.
  const [offers, setOffers] = useState<Backup[] | null>(null)
  const isDirty = draft !== saved

  // Only on opening: copies that differ from what the account has
  useEffect(() => {
    setOffers(readBackups(saved.id).filter(backup => !hasSameWriting(backup.draft, saved)))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [saved.id])

  useEffect(() => {
    if (!offers) return
    if (!isDirty) {
      writeBackups(draft.id, offers)
      return
    }
    const timer = setTimeout(
      () => writeBackups(draft.id, [...offers, { draft, savedAt: Date.now() }]),
      WRITE_DELAY_MS
    )
    return () => clearTimeout(timer)
  }, [draft, isDirty, offers])

  return {
    /** The newest copy still waiting for an answer */
    offer: offers?.at(-1) ?? null,
    /** Call once it has been brought back or discarded */
    clearOffer: () => setOffers(current => current?.slice(0, -1) ?? null),
  }
}
