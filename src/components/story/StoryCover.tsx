import Image from 'next/image'
import Link from 'next/link'
import { getCityPath, getCreatorPath, getStoryPath } from '@/lib/stories/links'
import type { Story } from '@/lib/stories/types'
import SaveButton from './saved/SaveButton'
import ShareButton from './share/ShareButton'
import styles from './Story.module.css'

export default function StoryCover({ story }: { story: Story }) {
  const { author, cover } = story
  const cityPath = getCityPath(story.city)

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
          {author.avatarUrl ? (
            <Image className={styles.avatar} src={author.avatarUrl} alt="" width={42} height={42} />
          ) : (
            <span className={styles.avatar} aria-hidden="true">
              {author.name.charAt(0).toUpperCase()}
            </span>
          )}
          <div>
            {story.sample ? (
              <strong>{author.name}</strong>
            ) : (
              <Link className={styles.author} href={getCreatorPath(author.username)}>{author.name}</Link>
            )}
            {author.bio && <p className={styles.small}>{author.bio}</p>}
          </div>
        </div>
        <div className={styles.actions}>
          {!story.sample && <SaveButton storyId={story.id} title={story.title} />}
          <ShareButton title={story.title} path={getStoryPath(author.username, story.slug)} />
          {cityPath && <Link href={cityPath}>More {story.city} stories</Link>}
        </div>
      </div>
    </header>
  )
}
