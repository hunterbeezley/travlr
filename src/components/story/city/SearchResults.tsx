import Link from 'next/link'
import { getChapterAnchor, getStoryPath } from '@/lib/stories/links'
import type { SearchResults as Results } from '@/lib/stories/search'
import styles from './City.module.css'

interface SearchResultsProps {
  query: string
  results: Results
  onClear: () => void
}

export default function SearchResults({ query, results, onClear }: SearchResultsProps) {
  const { places, stories } = results
  const total = places.length + stories.length

  return (
    <div className={styles.results}>
      <p role="status" className={total > 0 ? styles.visuallyHidden : undefined}>
        {total > 0
          ? `${places.length} places and ${stories.length} stories found`
          : `Nothing matches “${query}” yet. Try a neighborhood, a dish or a place name.`}
      </p>
      {total === 0 && (
        <button type="button" className={styles.button} onClick={onClear}>See all stories</button>
      )}
      {places.length > 0 && (
        <section>
          <h2>Places</h2>
          <ul>
            {places.map(place => (
              <li key={place.key}>
                <h3>{place.name}</h3>
                {place.neighborhood && <p className={styles.soft}>{place.neighborhood}</p>}
                {place.mentions.map(({ chapterId, story }) => (
                  <Link
                    key={chapterId}
                    href={`${getStoryPath(story.username, story.slug)}#${getChapterAnchor(chapterId)}`}
                  >
                    {story.title}, by {story.authorName}
                  </Link>
                ))}
              </li>
            ))}
          </ul>
        </section>
      )}
      {stories.length > 0 && (
        <section>
          <h2>Stories</h2>
          <ul>
            {stories.map(story => (
              <li key={story.id}>
                <h3>
                  <Link href={getStoryPath(story.username, story.slug)}>{story.title}</Link>
                </h3>
                <p className={styles.soft}>By {story.authorName}</p>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  )
}
