'use client'

import { useId, useState } from 'react'
import Image from 'next/image'
import { LIMITS, type DraftPhoto } from '@/lib/stories/draft'
import { getPhotoUrl, uploadPhoto } from '@/lib/stories/photos'
import styles from './Editor.module.css'

interface PhotoFieldProps {
  label: string
  userId: string
  limit: number
  photos: DraftPhoto[]
  onChange: (change: (photos: DraftPhoto[]) => DraftPhoto[]) => void
  onUploading: (isUploading: boolean) => void
}

export default function PhotoField({ label, userId, limit, photos, onChange, onUploading }: PhotoFieldProps) {
  const inputId = useId()
  const [isUploading, setIsUploading] = useState(false)
  const [error, setError] = useState('')

  const handleFiles = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files ?? []).slice(0, limit - photos.length)
    // Lets the same photo be picked again after a failure
    event.target.value = ''
    if (files.length === 0) return

    setError('')
    setIsUploading(true)
    onUploading(true)
    try {
      // One at a time: phones run short of memory decoding several at once
      for (const file of files) {
        const path = await uploadPhoto(file, userId)
        onChange(current => [...current, { id: crypto.randomUUID(), path, alt: '' }])
      }
    } catch {
      setError("That photo didn't upload. Try again, or pick a JPEG or PNG.")
    } finally {
      setIsUploading(false)
      onUploading(false)
    }
  }

  return (
    <div className={styles.field}>
      <span>{label} <small>optional</small></span>
      {photos.map(photo => (
        <div key={photo.id} className={styles.photo}>
          <div className={styles.thumb}>
            <Image src={getPhotoUrl(photo.path)} alt={photo.alt} fill sizes="96px" />
          </div>
          <label className={styles.field}>
            <span>Describe it for people who can&apos;t see it</span>
            <input
              value={photo.alt}
              maxLength={LIMITS.alt}
              onChange={event => {
                const alt = event.target.value
                onChange(current => current.map(item => (item.id === photo.id ? { ...item, alt } : item)))
              }}
            />
          </label>
          <button
            type="button"
            className={styles.textButton}
            onClick={() => onChange(current => current.filter(item => item.id !== photo.id))}
          >
            Remove photo
          </button>
        </div>
      ))}
      {photos.length < limit && (
        <>
          <input
            id={inputId}
            className={styles.fileInput}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            multiple={limit > 1}
            disabled={isUploading}
            onChange={handleFiles}
          />
          <label htmlFor={inputId} className={styles.button}>
            {isUploading ? 'Adding photo…' : 'Add photo'}
          </label>
        </>
      )}
      {error && <p role="alert" className={styles.error}>{error}</p>}
    </div>
  )
}
