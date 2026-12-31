import Image from 'next/image'
import { getChapterAnchor, getMapsUrl } from '@/lib/stories/links'
import type { StoryChapter as Chapter } from '@/lib/stories/types'
import MapsLink from './MapsLink'
import styles from './Story.module.css'

interface StoryChapterProps {
  chapter: Chapter
  number: number
  city: string
  /** Left out in the editor's preview */
  storyId?: string
}

export default function StoryChapter({ chapter, number, city, storyId }: StoryChapterProps) {
  const mapsUrl = getMapsUrl(chapter, city)
  const facts = [
    { label: 'What to get', value: chapter.whatToGet },
    { label: 'Best time', value: chapter.bestTime },
  ].filter(fact => fact.value)
  const photoCount = chapter.images.length

  return (
    <article id={getChapterAnchor(chapter.id)} className={styles.chapter} data-chapter={number - 1}>
      {/* The numbered stop, matching the pin on the map */}
      <span className={styles.stop} aria-hidden="true">{number}</span>
      <div className={styles.chapterHead}>
        <h2>
          <span className={styles.visuallyHidden}>Stop {number}: </span>
          {chapter.placeName}
        </h2>
        {chapter.neighborhood && <p className={styles.neighborhood}>{chapter.neighborhood}</p>}
      </div>
      {photoCount > 0 && (
        // Phones swipe through several photos rather than scroll past them all
        <div
          className={styles.chapterImages}
          data-count={photoCount}
          role={photoCount > 1 ? 'group' : undefined}
          aria-label={photoCount > 1 ? `${photoCount} photos of ${chapter.placeName}` : undefined}
          tabIndex={photoCount > 1 ? 0 : undefined}
        >
          {chapter.images.map(image => (
            <div key={image.src} className={styles.chapterImage}>
              <Image src={image.src} alt={image.alt} fill sizes="(min-width: 900px) 50vw, 86vw" />
            </div>
          ))}
        </div>
      )}
      {chapter.body && <p className={styles.reading}>{chapter.body}</p>}
      {facts.length > 0 && (
        <dl className={styles.facts}>
          {facts.map(fact => (
            <div key={fact.label}>
              <dt>{fact.label}</dt>
              <dd>{fact.value}</dd>
            </div>
          ))}
        </dl>
      )}
      {mapsUrl && (
        <MapsLink className={styles.button} href={mapsUrl} storyId={storyId}>Open in Google Maps</MapsLink>
      )}
    </article>
  )
}
