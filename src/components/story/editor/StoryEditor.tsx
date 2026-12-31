'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { countAction } from '@/lib/analytics'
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
import { useDraftBackup } from '@/lib/stories/useDraftBackup'
import ChapterEditor from './ChapterEditor'
import PhotoField from './PhotoField'
import PlaceSearch from './PlaceSearch'
import PublishedPanel from './PublishedPanel'
import StoryPreview from './StoryPreview'
import UsernameStep from './UsernameStep'
import styles from './Editor.module.css'

interface StoryEditorProps {
  initialDraft: StoryDraft
  userId: string
}

type View = 'edit' | 'preview' | 'published'

const backupFormat = new Intl.DateTimeFormat(undefined, {
  weekday: 'short',
  month: 'short',
  day: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
})

export default function StoryEditor({ initialDraft, userId }: StoryEditorProps) {
  const router = useRouter()
  const [draft, setDraft] = useState(initialDraft)
  const [saved, setSaved] = useState(initialDraft)
  const [view, setView] = useState<View>('edit')
  const [openId, setOpenId] = useState<string | null>(
    initialDraft.chapters.length === 1 ? initialDraft.chapters[0].id : null
  )
  const [isBusy, setIsBusy] = useState(false)
  const [uploads, setUploads] = useState(0)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const backup = useDraftBackup(draft, saved)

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

  // Publishing goes through the preview, so nobody publishes sight unseen
  const handleReview = () => {
    const problem = getPublishProblem(draft)
    setError(problem ?? '')
    if (!problem) setView('preview')
  }

  const handlePublish = () =>
    run(getPublishProblem(draft), async () => {
      await save()
      markStored(draft, { ...(await publishStory(draft)), isPublished: true })
      // Putting a story back up isn't a new one
      if (!draft.publishedAt) countAction('Story published')
      setView('published')
    })

  const handleUnpublish = () => {
    const ok = window.confirm(
      `Unpublish "${saved.title}"? Its link stops working in a minute or two. You can publish it again anytime.`
    )
    if (!ok) return
    run(null, async () => {
      await unpublishStory(draft.id)
      markStored(saved, { isPublished: false })
      setMessage('Unpublished. The page goes away in a minute or two.')
    })
  }

  const handleDelete = () => {
    if (!window.confirm(`Delete "${saved.title}" and its photos? This can't be undone.`)) return
    run(null, async () => {
      await deleteStory(draft.id)
      await removePhotos([...new Set([...getPhotoPaths(saved), ...getPhotoPaths(draft)])])
      setSaved(draft)
      router.push('/write')
    })
  }

  const handleRestore = () => {
    if (!backup.offer) return
    if (isDirty && !window.confirm('Replace what you have typed since opening with the copy on this device?')) return
    // Writing comes from the copy; whether it's published comes from the account
    const { isPublished, publishedAt, slug, username } = saved
    setDraft({ ...backup.offer.draft, isPublished, publishedAt, slug, username })
    backup.clearOffer()
  }

  const handleFixAlt = () => {
    const chapter = draft.chapters.find(item => item.photos.some(photo => !photo.alt.trim()))
    setOpenId(chapter?.id ?? null)
    setView('edit')
  }

  if (view === 'preview') {
    return (
      <StoryPreview
        draft={draft}
        isBusy={isBusy}
        error={error}
        onPublish={saved.isPublished ? undefined : handlePublish}
        onBack={() => setView('edit')}
      />
    )
  }

  if (view === 'published') {
    return <PublishedPanel draft={draft} onKeepEditing={() => setView('edit')} onFixAlt={handleFixAlt} />
  }

  return (
    <main className={styles.page}>
      <h1 className={styles.visuallyHidden}>Edit {saved.title || 'story'}</h1>
      <Link
        className={styles.back}
        href="/write"
        onClick={event => {
          if (isDirty && !window.confirm('Your changes are kept on this device but not saved to your account. Leave anyway?')) event.preventDefault()
        }}
      >
        Your stories
      </Link>

      {backup.offer && (
        <div className={styles.nudge} role="region" aria-label="Unsaved writing">
          <p>
            This device kept writing you hadn&rsquo;t saved, from {backupFormat.format(backup.offer.savedAt)}.
          </p>
          <div className={styles.nudgeActions}>
            <button type="button" className={styles.primary} onClick={handleRestore}>Bring it back</button>
            <button type="button" className={styles.textButton} onClick={backup.clearOffer}>Discard it</button>
          </div>
        </div>
      )}

      {!draft.username && (
        <UsernameStep
          userId={userId}
          heading="Pick a username so you can publish"
          onDone={username => markStored(saved, { username })}
        />
      )}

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
          className={styles.reading}
          rows={3}
          value={draft.intro}
          maxLength={LIMITS.intro}
          placeholder="Set the scene. Who is this for, and what ties these places together?"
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
      {draft.chapters.length === 0 && (
        <p className={styles.hint}>
          Each place becomes a numbered stop, with your notes and photos. Only {draft.city} for now.
        </p>
      )}
      <div className={styles.route}>
        {draft.chapters.map((chapter, index) => (
          <ChapterEditor
            key={chapter.id}
            chapter={chapter}
            index={index}
            total={draft.chapters.length}
            city={draft.city}
            userId={userId}
            isOpen={openId === chapter.id}
            onToggle={() => setOpenId(current => (current === chapter.id ? null : chapter.id))}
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
      </div>
      <PlaceSearch
        label={draft.chapters.length > 0 ? 'Add another place' : `Add your first place in ${draft.city}`}
        onSelect={place => {
          const chapter = createChapter(place.id, place.name)
          updateChapters(chapters => [...chapters, chapter])
          setOpenId(chapter.id)
        }}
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
            {uploads > 0 ? 'Adding photo…' : message || (isDirty ? 'Unsaved changes, kept on this device' : '')}
          </p>
          {saved.isPublished && draft.username && (
            <a href={getStoryPath(draft.username, draft.slug)} target="_blank" rel="noopener">View story</a>
          )}
        </div>
        <div className={styles.barButtons}>
          {draft.isPublished ? (
            <>
              <button type="button" className={styles.button} disabled={isLocked} onClick={() => setView('preview')}>
                Preview
              </button>
              <button type="button" className={styles.primary} disabled={isLocked || !isDirty} onClick={handleSave}>
                {isBusy ? 'Saving…' : 'Save changes'}
              </button>
            </>
          ) : (
            <>
              <button type="button" className={styles.button} disabled={isLocked || !isDirty} onClick={handleSave}>
                {isBusy ? 'Saving…' : 'Save draft'}
              </button>
              <button type="button" className={styles.primary} disabled={isLocked} onClick={handleReview}>
                Preview and publish
              </button>
            </>
          )}
        </div>
      </div>
    </main>
  )
}
