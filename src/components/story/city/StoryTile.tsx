import Image from 'next/image'
import Link from 'next/link'
import { getStoryPath } from '@/lib/stories/links'
import type { CityStory } from '@/lib/stories/search'
import styles from './City.module.css'

interface StoryTileProps {
  story: CityStory
  isLead: boolean
  /** Off on the author's own page */
  showAuthor?: boolean
}

export default function StoryTile({ story, isLead, showAuthor = true }: StoryTileProps) {
  const places = story.places.map(place => place.name).join(', ')

  return (
    <Link
      className={isLead ? styles.lead : styles.tile}
      href={getStoryPath(story.username, story.slug)}
    >
      {story.image && (
        <div className={styles.tileImage}>
          <Image
            src={story.image.src}
            alt={story.image.alt}
            fill
            preload={isLead}
            sizes={isLead ? '(min-width: 760px) 60vw, 100vw' : '(min-width: 760px) 33vw, 100vw'}
          />
        </div>
      )}
      <div className={styles.tileText}>
        <h2>{story.title}</h2>
        {story.intro && <p className={styles.intro}>{story.intro}</p>}
        {showAuthor && <p className={styles.soft}>By {story.authorName}</p>}
        {places && <p className={styles.places}>{places}</p>}
      </div>
    </Link>
  )
}
