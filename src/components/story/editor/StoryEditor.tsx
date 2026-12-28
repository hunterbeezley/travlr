'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  createChapter,
  getPublishProblem,
  getSaveProblem,
  LIMITS,
  type DraftChapter,
  type StoryDraft,
} from '@/lib/stories/draft'
import {
  deleteStory,
  getPhotoPaths,
  publishStory,
  saveDraft,
  unpublishStory,
} from '@/lib/stories/editorApi'
import { getStoryPath } from '@/lib/stories/links'
import { removePhotos } from '@/lib/stories/photos'
import ChapterEditor from './ChapterEditor'
import PhotoField from './PhotoField'
import PlaceSearch from './PlaceSearch'
import styles from './Editor.module.css'

interface StoryEditorProps {
  initialDraft: StoryDraft
  userId: string
}

export default function StoryEditor({ initialDraft, userId }: StoryEditorProps) {
  const router = useRouter()
  const [draft, setDraft] = useState(initialDraft)
  const [saved, setSaved] = useState(initialDraft)
  const [isBusy, setIsBusy] = useState(false)
  const [uploads, setUploads] = useState(0)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  const isDirty = draft !== saved
  const isLocked = isBusy || uploads > 0

  useEffect(() => {
    if (!isDirty) return
    const warn = (event: BeforeUnloadEvent) => event.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [isDirty])

  const update = (changes: Partial<StoryDraft>) => {
    setMessage('')
    setDraft(current => ({ ...current, ...changes }))
  }

  const updateChapters = (change: (chapters: DraftChapter[]) => DraftChapter[]) => {
    setMessage('')
    setDraft(current => ({ ...current, chapters: change(current.chapters) }))
  }

  const moveChapter = (index: number, offset: -1 | 1) =>
    updateChapters(chapters => {
      const next = [...chapters]
      const [moved] = next.splice(index, 1)
      next.splice(index + offset, 0, moved)
      return next
    })

  const trackUpload = (isUploading: boolean) => setUploads(count => count + (isUploading ? 1 : -1))

  const run = async (problem: string | null, action: () => Promise<void>) => {
    setMessage('')
    setError(problem ?? '')
    if (problem) return
    setIsBusy(true)
    try {
      await action()
    } catch {
      setError("That didn't save. Your writing is still here. Check your connection and try again.")
    } finally {
      setIsBusy(false)
    }
  }

  const save = async () => {
    await saveDraft(draft, saved)
    setSaved(draft)
    const inUse = new Set(getPhotoPaths(draft))
    await removePhotos(getPhotoPaths(saved).filter(path => !inUse.has(path)))
  }

  /** Apply changes made by the server, keeping anything typed in the meantime */
  const markStored = (stored: StoryDraft, changes: Partial<StoryDraft>) => {
    const next = { ...stored, ...changes }
    setSaved(next)
    setDraft(current => (current === stored ? next : { ...current, ...changes }))
  }

  const handleSave = () =>
    run(getSaveProblem(draft), async () => {
      await save()
      setMessage(draft.isPublished ? 'Saved. The public page updates in a minute or two.' : 'Draft saved')
    })

  const handlePublish = () =>
    run(getPublishProblem(draft), async () => {
      await save()
      markStored(draft, { ...(await publishStory(draft)), isPublished: true })
      setMessage('Published. Anyone with the link can read it.')
    })

  const handleUnpublish = () =>
    run(null, async () => {
      await unpublishStory(draft.id)
      markStored(saved, { isPublished: false })
      setMessage('Unpublished. The page goes away in a minute or two.')
    })

  const handleDelete = () => {
    if (!window.confirm(`Delete "${saved.title}" and its photos? This can't be undone.`)) return
    run(null, async () => {
      await deleteStory(draft.id)
      await removePhotos([...new Set([...getPhotoPaths(saved), ...getPhotoPaths(draft)])])
      setSaved(draft)
      router.push('/write')
    })
  }

  return (
    <main className={styles.page}>
      <Link
        className={styles.back}
        href="/write"
        onClick={event => {
          if (isDirty && !window.confirm('Leave without saving your changes?')) event.preventDefault()
        }}
      >
        Your stories
      </Link>

      <label className={styles.field}>
        <span>Title</span>
        <textarea
          className={styles.title}
          rows={2}
          value={draft.title}
          maxLength={LIMITS.title}
          onChange={event => update({ title: event.target.value.replace(/\n/g, ' ') })}
        />
      </label>
      <label className={styles.field}>
        <span>Introduction <small>optional</small></span>
        <textarea
          rows={3}
          value={draft.intro}
          maxLength={LIMITS.intro}
          onChange={event => update({ intro: event.target.value })}
        />
      </label>
      <PhotoField
        label="Cover photo"
        userId={userId}
        limit={1}
        photos={draft.coverPath ? [{ id: draft.coverPath, path: draft.coverPath, alt: draft.coverAlt }] : []}
        onChange={change =>
          setDraft(current => {
            const { coverPath, coverAlt } = current
            const [cover] = change(coverPath ? [{ id: coverPath, path: coverPath, alt: coverAlt }] : [])
            return { ...current, coverPath: cover?.path ?? null, coverAlt: cover?.alt ?? '' }
          })
        }
        onUploading={trackUpload}
      />

      <h2>Places</h2>
      {draft.chapters.map((chapter, index) => (
        <ChapterEditor
          key={chapter.id}
          chapter={chapter}
          index={index}
          total={draft.chapters.length}
          city={draft.city}
          userId={userId}
          onChange={change =>
            updateChapters(chapters =>
              chapters.map(item => (item.id === chapter.id ? change(item) : item))
            )
          }
          onMove={offset => moveChapter(index, offset)}
          onRemove={() => updateChapters(chapters => chapters.filter(({ id }) => id !== chapter.id))}
          onUploading={trackUpload}
        />
      ))}
      <PlaceSearch
        label={draft.chapters.length > 0 ? 'Add another place' : 'Add your first place'}
        onSelect={place => updateChapters(chapters => [...chapters, createChapter(place.id, place.name)])}
      />

      <div className={styles.manage}>
        {saved.isPublished && (
          <button type="button" className={styles.button} disabled={isLocked} onClick={handleUnpublish}>
            Unpublish
          </button>
        )}
        <button type="button" className={styles.danger} disabled={isLocked} onClick={handleDelete}>
          Delete story
        </button>
      </div>

      <div className={styles.bar}>
        <div className={styles.barStatus}>
          {error && <p role="alert" className={styles.error}>{error}</p>}
          <p role="status" className={styles.hint}>
            {uploads > 0 ? 'Adding photo…' : message || (isDirty ? 'Unsaved changes' : '')}
          </p>
          {draft.isPublished && draft.username && (
            <a href={getStoryPath(draft.username, draft.slug)} target="_blank" rel="noopener">View story</a>
          )}
        </div>
        {draft.isPublished ? (
          <button type="button" className={styles.primary} disabled={isLocked || !isDirty} onClick={handleSave}>
            {isBusy ? 'Saving…' : 'Save changes'}
          </button>
        ) : (
          <>
            <button type="button" className={styles.button} disabled={isLocked || !isDirty} onClick={handleSave}>
              {isBusy ? 'Saving…' : 'Save draft'}
            </button>
            <button type="button" className={styles.primary} disabled={isLocked} onClick={handlePublish}>
              Publish
            </button>
          </>
        )}
      </div>
    </main>
  )
}
