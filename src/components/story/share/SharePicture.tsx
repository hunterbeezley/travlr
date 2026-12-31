'use client'

import { useEffect, useState } from 'react'
import { countAction } from '@/lib/analytics'
import { PICTURE_SHAPES, type PictureShape } from './shapes'
import styles from './Share.module.css'

// Instagram's own names, with the shape, since "story" means something else here
const LABELS = { story: 'Story 9:16', post: 'Post 4:5' }
const HINTS = {
  story: "Choose Instagram, then Story. We'll copy your link so you can paste it into a Link sticker.",
  post: "Choose Instagram, then Post. Links in captions can't be tapped, so the picture shows where to find you.",
}

interface Picture {
  shape: PictureShape
  /** Null when it couldn't be drawn */
  file: File | null
}

export default function SharePicture({ path }: { path: string }) {
  const [shape, setShape] = useState<PictureShape>('story')
  const [picture, setPicture] = useState<Picture | null>(null)
  const [message, setMessage] = useState('')
  const src = `${path}/picture/${shape}`

  // Phones only open the share sheet straight after a tap, so the picture has
  // to be here before then
  useEffect(() => {
    const controller = new AbortController()
    fetch(src, { signal: controller.signal })
      .then(async response => {
        if (!response.ok) throw new Error(`Picture returned ${response.status}`)
        const file = new File([await response.blob()], `travlr-${shape}.jpg`, { type: 'image/jpeg' })
        setPicture({ shape, file })
      })
      .catch(() => {
        if (!controller.signal.aborted) setPicture({ shape, file: null })
      })
    return () => controller.abort()
  }, [src, shape])

  const current = picture?.shape === shape ? picture : null
  const file = current?.file ?? null
  const canShare = file !== null && Boolean(navigator.canShare?.({ files: [file] }))

  const handleShare = async () => {
    if (!file) return
    setMessage('')
    // Not awaited: the share sheet has to open within the same tap
    navigator.clipboard
      ?.writeText(`${window.location.origin}${path}`)
      .then(() => setMessage('Link copied'), () => undefined)
    try {
      // The picture alone. Phones may drop it when a link comes along.
      await navigator.share({ files: [file] })
      countAction('Shared', { method: 'picture' })
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return
      setMessage("Sharing didn't open. Press and hold the picture to save it, then add it in Instagram.")
    }
  }

  return (
    <div className={styles.picture}>
      <fieldset className={styles.shapes}>
        <legend>Picture for Instagram</legend>
        {PICTURE_SHAPES.map(option => (
          <label key={option}>
            <input
              type="radio"
              name="picture-shape"
              checked={shape === option}
              onChange={() => {
                setShape(option)
                setMessage('')
              }}
            />
            {LABELS[option]}
          </label>
        ))}
      </fieldset>
      <div className={styles.preview} data-shape={shape}>
        {/* eslint-disable-next-line @next/next/no-img-element -- shown as is, so it can be saved from here */}
        {file && <img src={src} alt="The picture that will be shared" />}
        {!current && <p>Making your picture…</p>}
        {current && !file && <p role="alert">The picture didn&apos;t load. You can still share the link.</p>}
      </div>
      {file && !canShare ? (
        <>
          <a
            className={styles.primary}
            href={src}
            download={file.name}
            onClick={() => countAction('Shared', { method: 'picture' })}
          >
            Save picture
          </a>
          <p>This browser can&apos;t send pictures to other apps. Save it, then add it in Instagram.</p>
        </>
      ) : (
        <>
          <button type="button" className={styles.primary} disabled={!file} onClick={handleShare}>
            Share picture
          </button>
          <p>{HINTS[shape]}</p>
        </>
      )}
      <p role="status" className={styles.status}>{message}</p>
    </div>
  )
}
