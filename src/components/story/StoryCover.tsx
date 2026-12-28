import Image from 'next/image'
import type { Story } from '@/lib/stories/types'
import ShareButton from './ShareButton'
import styles from './Story.module.css'

export default function StoryCover({ story }: { story: Story }) {
  const { author, cover } = story

  return (
    <header className={cover ? styles.cover : styles.coverPlain}>
      {cover && (
        <div className={styles.coverImage}>
          <Image src={cover.src} alt={cover.alt} fill preload sizes="(min-width: 900px) 50vw, 100vw" />
        </div>
      )}
      <div className={styles.coverText}>
        <h1>{story.title}</h1>
        {story.intro && <p className={styles.reading}>{story.intro}</p>}
        <div className={styles.byline}>
          <span className={styles.avatar} aria-hidden="true">
            {author.name.charAt(0).toUpperCase()}
          </span>
          <div>
            <strong>{author.name}</strong>
            {author.bio && <p className={styles.small}>{author.bio}</p>}
          </div>
        </div>
        <ShareButton title={story.title} />
      </div>
    </header>
  )
}
