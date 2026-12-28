import type { Story } from '@/lib/stories/types'
import styles from './Story.module.css'

export default function StoryFooter({ story }: { story: Story }) {
  return (
    <footer className={styles.footer}>
      <h2>Know {story.city} better?</h2>
      <p className={styles.reading}>Travlr is where locals share the places they&apos;d send a friend.</p>
      {/* A plain link: the main app has its own root layout */}
      {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
      <a className={styles.button} href="/">Go to Travlr</a>
      {story.sample && (
        <details className={styles.small}>
          <summary>Sample story and photo credits</summary>
          <p>
            The author and places are made up. Photos don&apos;t show the places named. They are used under{' '}
            <a href="https://creativecommons.org/licenses/by/2.0/">CC BY 2.0</a>, resized and cropped.
          </p>
          <ul>
            {story.sample.credits.map(credit => (
              <li key={credit.url}>
                <a href={credit.url}>{credit.title}</a> by {credit.author}
              </li>
            ))}
          </ul>
        </details>
      )}
    </footer>
  )
}
