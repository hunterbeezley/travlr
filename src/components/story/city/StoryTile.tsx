import { useId } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import RouteLine from '@/components/story/RouteLine'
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
  const titleId = useId()
  const places = story.places.map(place => place.name).join(', ')

  return (
    // Named by the title alone, so a screen reader doesn't read the whole card
    <Link
      className={isLead ? styles.lead : styles.tile}
      href={getStoryPath(story.username, story.slug)}
      aria-labelledby={titleId}
    >
      {story.image && (
        <div className={styles.tileImage}>
          <Image
            src={story.image.src}
            alt=""
            fill
            preload={isLead}
            sizes={isLead ? '(min-width: 760px) 60vw, 100vw' : '(min-width: 760px) 33vw, 100vw'}
          />
        </div>
      )}
      <div className={styles.tileText}>
        <h2 id={titleId}>{story.title}</h2>
        {story.intro && <p className={styles.intro}>{story.intro}</p>}
        {showAuthor && <p className={styles.soft}>By {story.authorName}</p>}
        {story.places.length > 0 && (
          <div className={styles.tilePlaces}>
            <RouteLine count={story.places.length} size="small" />
            <p className={styles.places}>{places}</p>
          </div>
        )}
      </div>
    </Link>
  )
}
