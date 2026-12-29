'use client'

import { useEffect, useRef, useState } from 'react'
import { LIMITS, type DraftChapter } from '@/lib/stories/draft'
import { getMapsUrl } from '@/lib/stories/links'
import PhotoField from './PhotoField'
import PlaceSearch from './PlaceSearch'
import styles from './Editor.module.css'

interface ChapterEditorProps {
  chapter: DraftChapter
  index: number
  total: number
  city: string
  userId: string
  /** One place is open at a time; the rest fold down to a line each */
  isOpen: boolean
  onToggle: () => void
  onChange: (change: (chapter: DraftChapter) => DraftChapter) => void
  onMove: (offset: -1 | 1) => void
  onRemove: () => void
  onUploading: (isUploading: boolean) => void
}

type TextField = 'placeName' | 'neighborhood' | 'body' | 'whatToGet' | 'bestTime'

const DETAILS: { field: TextField; label: string; placeholder: string; limit: number }[] = [
  { field: 'neighborhood', label: 'Neighborhood', placeholder: 'Alberta', limit: LIMITS.neighborhood },
  { field: 'whatToGet', label: 'What to get', placeholder: 'Bratwurst, extra kraut', limit: LIMITS.detail },
  { field: 'bestTime', label: 'Best time', placeholder: 'Weekday lunch', limit: LIMITS.detail },
]

function getSummary(chapter: DraftChapter): string {
  const parts = []
  const firstLine = chapter.body.trim().split('\n')[0]
  parts.push(firstLine ? firstLine : 'Nothing written yet')
  if (chapter.photos.length > 0) {
    parts.push(`${chapter.photos.length} ${chapter.photos.length === 1 ? 'photo' : 'photos'}`)
  }
  return parts.join(' · ')
}

export default function ChapterEditor({
  chapter,
  index,
  total,
  city,
  userId,
  isOpen,
  onToggle,
  onChange,
  onMove,
  onRemove,
  onUploading,
}: ChapterEditorProps) {
  const [isSwapping, setIsSwapping] = useState(false)
  const hasDetails = DETAILS.some(({ field }) => chapter[field].trim())
  const [showDetails, setShowDetails] = useState(hasDetails)
  const upRef = useRef<HTMLButtonElement>(null)
  const downRef = useRef<HTMLButtonElement>(null)
  const movedRef = useRef<-1 | 1 | null>(null)
  const name = chapter.placeName || `Place ${index + 1}`
  const panelId = `place-panel-${chapter.id}`
  const mapsUrl = getMapsUrl(
    {
      ...chapter,
      location:
        chapter.latitude !== null && chapter.longitude !== null
          ? { lat: chapter.latitude, lng: chapter.longitude }
          : null,
    },
    city
  )

  // After a move, keep focus on the same button, or on the other one when
  // the place has reached the end and its button is disabled
  useEffect(() => {
    const direction = movedRef.current
    if (direction === null) return
    movedRef.current = null
    const same = direction === -1 ? upRef.current : downRef.current
    const other = direction === -1 ? downRef.current : upRef.current
    ;(same && !same.disabled ? same : other)?.focus()
  }, [index])

  const move = (direction: -1 | 1) => {
    movedRef.current = direction
    onMove(direction)
  }

  const setText = (field: TextField, value: string) =>
    onChange(current => ({ ...current, [field]: value }))

  const handleRemove = () => {
    const hasWork = chapter.body.trim() || chapter.photos.length > 0
    if (!hasWork || window.confirm(`Remove ${name} and everything you added to it?`)) onRemove()
  }

  return (
    <section className={styles.card} data-open={isOpen ? '' : undefined} aria-label={name}>
      <div className={styles.cardHead}>
        <span className={styles.stop} aria-hidden="true">{index + 1}</span>
        <button
          type="button"
          className={styles.cardToggle}
          aria-expanded={isOpen}
          aria-controls={panelId}
          onClick={onToggle}
        >
          <strong>{name}</strong>
          {!isOpen && <span>{getSummary(chapter)}</span>}
        </button>
        <div className={styles.order}>
          <button
            ref={upRef}
            type="button"
            className={styles.iconButton}
            disabled={index === 0}
            aria-label={`Move ${name} up`}
            onClick={() => move(-1)}
          >
            <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 10l5-5 5 5" /></svg>
          </button>
          <button
            ref={downRef}
            type="button"
            className={styles.iconButton}
            disabled={index === total - 1}
            aria-label={`Move ${name} down`}
            onClick={() => move(1)}
          >
            <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 6l5 5 5-5" /></svg>
          </button>
        </div>
      </div>

      {isOpen && (
        <div id={panelId} className={styles.cardBody}>
          <label className={styles.field}>
            <span>Name</span>
            <input
              value={chapter.placeName}
              maxLength={LIMITS.placeName}
              onChange={event => setText('placeName', event.target.value)}
            />
          </label>
          <div className={styles.links}>
            {mapsUrl && <a href={mapsUrl} target="_blank" rel="noopener noreferrer">Check on Google Maps</a>}
            <button type="button" className={styles.textButton} onClick={() => setIsSwapping(!isSwapping)}>
              {isSwapping ? 'Keep this location' : 'Change location'}
            </button>
          </div>
          {isSwapping && (
            <PlaceSearch
              label="Find the right location"
              onSelect={place => {
                onChange(current => ({ ...current, googlePlaceId: place.id, latitude: null, longitude: null }))
                setIsSwapping(false)
              }}
            />
          )}

          <label className={styles.field}>
            <span>Why you&apos;d send a friend here</span>
            <textarea
              className={styles.reading}
              rows={5}
              value={chapter.body}
              maxLength={LIMITS.body}
              placeholder="What makes it worth the trip? What should they order, and where should they sit?"
              onChange={event => setText('body', event.target.value)}
            />
          </label>
          <PhotoField
            label="Photos"
            userId={userId}
            limit={LIMITS.photosPerPlace}
            photos={chapter.photos}
            onChange={change => onChange(current => ({ ...current, photos: change(current.photos) }))}
            onUploading={onUploading}
          />

          {showDetails ? (
            <div className={styles.details}>
              {DETAILS.map(({ field, label, placeholder, limit }) => (
                <label key={field} className={styles.field}>
                  <span>{label} <small>optional</small></span>
                  <input
                    value={chapter[field]}
                    maxLength={limit}
                    placeholder={placeholder}
                    onChange={event => setText(field, event.target.value)}
                  />
                </label>
              ))}
            </div>
          ) : (
            <button type="button" className={styles.textButton} onClick={() => setShowDetails(true)}>
              Add details: neighborhood, what to get, best time
            </button>
          )}

          <div className={styles.cardFoot}>
            <button type="button" className={styles.button} onClick={onToggle}>Done with this place</button>
            <button type="button" className={styles.dangerText} onClick={handleRemove}>
              Remove {name}
            </button>
          </div>
        </div>
      )}
    </section>
  )
}
