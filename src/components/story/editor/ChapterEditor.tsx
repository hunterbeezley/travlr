'use client'

import { useState } from 'react'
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

export default function ChapterEditor({
  chapter,
  index,
  total,
  city,
  userId,
  onChange,
  onMove,
  onRemove,
  onUploading,
}: ChapterEditorProps) {
  const [isSwapping, setIsSwapping] = useState(false)
  const name = chapter.placeName || `Place ${index + 1}`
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

  const setText = (field: TextField, value: string) =>
    onChange(current => ({ ...current, [field]: value }))

  const handleRemove = () => {
    const hasWork = chapter.body.trim() || chapter.photos.length > 0
    if (!hasWork || window.confirm(`Remove ${name} and everything you added to it?`)) onRemove()
  }

  return (
    <section className={styles.card} aria-label={name}>
      <div className={styles.cardHead}>
        <strong>{index + 1}</strong>
        <button
          type="button"
          className={styles.button}
          disabled={index === 0}
          aria-label={`Move ${name} up`}
          onClick={() => onMove(-1)}
        >
          Up
        </button>
        <button
          type="button"
          className={styles.button}
          disabled={index === total - 1}
          aria-label={`Move ${name} down`}
          onClick={() => onMove(1)}
        >
          Down
        </button>
        <button type="button" className={styles.danger} aria-label={`Remove ${name}`} onClick={handleRemove}>
          Remove
        </button>
      </div>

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
          rows={4}
          value={chapter.body}
          maxLength={LIMITS.body}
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
    </section>
  )
}
