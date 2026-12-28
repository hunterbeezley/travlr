import Image from 'next/image'
import { getChapterAnchor, getMapsUrl } from '@/lib/stories/links'
import type { StoryChapter as Chapter } from '@/lib/stories/types'
import styles from './Story.module.css'

interface StoryChapterProps {
  chapter: Chapter
  number: number
  city: string
}

export default function StoryChapter({ chapter, number, city }: StoryChapterProps) {
  const mapsUrl = getMapsUrl(chapter, city)
  const facts = [
    { label: 'Get', value: chapter.whatToGet },
    { label: 'Best time', value: chapter.bestTime },
  ].filter(fact => fact.value)

  return (
    <article id={getChapterAnchor(chapter.id)} className={styles.chapter} data-chapter={number - 1}>
      <div>
        <h2>{number}. {chapter.placeName}</h2>
        {chapter.neighborhood && <p className={styles.neighborhood}>{chapter.neighborhood}</p>}
      </div>
      {chapter.images.map(image => (
        <div key={image.src} className={styles.chapterImage}>
          <Image src={image.src} alt={image.alt} fill sizes="(min-width: 900px) 50vw, 90vw" />
        </div>
      ))}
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
        <a className={styles.button} href={mapsUrl} target="_blank" rel="noopener noreferrer">
          Open in Google Maps
        </a>
      )}
    </article>
  )
}
