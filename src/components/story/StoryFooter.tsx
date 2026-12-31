import Link from 'next/link'
import FollowButton from '@/components/FollowButton'
import { getCityPath, getCreatorPath, getEditPath } from '@/lib/stories/links'
import type { Story } from '@/lib/stories/types'
import OwnerSwitch from './OwnerSwitch'
import SaveButton from './saved/SaveButton'
import styles from './Story.module.css'

export default function StoryFooter({ story }: { story: Story }) {
  const cityPath = getCityPath(story.city)

  return (
    <footer className={styles.footer}>
      {story.author.id && (
        <OwnerSwitch
          authorId={story.author.id}
          owner={
            <div className={styles.footerAuthor}>
              <p className={styles.reading}>This is your story, as readers see it.</p>
              <div className={styles.actions}>
                <Link className={styles.edit} href={getEditPath(story.id)}>Edit story</Link>
                <Link href="/write">Your stories</Link>
              </div>
            </div>
          }
        >
          <div className={styles.footerAuthor}>
            <p className={styles.reading}>
              Like {story.author.name}&apos;s picks? Follow to see their next story on your home page.
            </p>
            <FollowButton userId={story.author.id} name={story.author.name} />
          </div>
        </OwnerSwitch>
      )}
      <h2>{cityPath ? `Find more in ${story.city}` : 'Find more on Travlr'}</h2>
      <p className={styles.reading}>Travlr is where locals share the places they&apos;d send a friend.</p>
      <div className={styles.actions}>
        {!story.sample && <SaveButton storyId={story.id} title={story.title} />}
        {cityPath && <Link className={styles.button} href={cityPath}>More {story.city} stories</Link>}
        {!story.sample && (
          <Link className={styles.button} href={getCreatorPath(story.author.username)}>
            More by {story.author.name}
          </Link>
        )}
        <Link className={styles.button} href="/write">Write your own</Link>
      </div>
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
