import Link from 'next/link'
import styles from '@/components/story/Story.module.css'
import { LAUNCH_CITY } from '@/lib/stories/draft'

export default function CreatorNotFound() {
  return (
    <main className={styles.message}>
      <h1>We can&apos;t find that writer</h1>
      <p>The link may be mistyped, or they may have changed their username.</p>
      <Link className={styles.button} href={`/city/${LAUNCH_CITY.slug}`}>
        Browse {LAUNCH_CITY.name} stories
      </Link>
    </main>
  )
}
