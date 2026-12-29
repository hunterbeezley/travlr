import Image from 'next/image'
import { getStoryPath } from '@/lib/stories/links'
import type { MapStory } from '@/lib/stories/mapPlaces'
import styles from './StoriesMap.module.css'

interface StoryShelfProps {
  stories: MapStory[]
  hasOwnPlaces: boolean
  cityPath: string
}

/** A few stories by other people. Their places are the stop-colored circles. */
export default function StoryShelf({ stories, hasOwnPlaces, cityPath }: StoryShelfProps) {
  return (
    <section className={styles.shelf} aria-label="Stories to read">
      <div className={styles.shelfHeader}>
        <h2>Stories to read</h2>
        <a href={cityPath}>See all</a>
      </div>
      {/* A key for the pins, which differ by shape as well as color */}
      <p className={styles.key}>
        <span>Places in stories</span>
        {hasOwnPlaces && <span data-mine>Your places</span>}
      </p>
      {stories.length === 0 && <p className={styles.soft}>No stories from other people yet.</p>}
      <ul>
        {stories.map(story => (
          <li key={story.id}>
            <a href={getStoryPath(story.username, story.slug)}>
              {story.image && (
                <Image src={story.image.src} alt="" width={64} height={64} sizes="64px" />
              )}
              <div>
                <strong>{story.title}</strong>
                <span>By {story.authorName}</span>
              </div>
            </a>
          </li>
        ))}
      </ul>
    </section>
  )
}
