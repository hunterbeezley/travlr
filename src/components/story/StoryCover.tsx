import Image from 'next/image'
import Link from 'next/link'
import FollowButton from '@/components/FollowButton'
import { getCityPath, getCreatorPath, getEditPath, getStoryPath } from '@/lib/stories/links'
import type { Story } from '@/lib/stories/types'
import OwnerSwitch from './OwnerSwitch'
import SaveButton from './saved/SaveButton'
import ShareButton from './share/ShareButton'
import RouteLine from './RouteLine'
import styles from './Story.module.css'

interface StoryCoverProps {
  story: Story
  /** In the editor's preview, where saving, sharing and following do nothing yet */
  isPreview?: boolean
}

export default function StoryCover({ story, isPreview = false }: StoryCoverProps) {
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
        {story.chapters.length > 0 && (
          <RouteLine count={story.chapters.length} label={`in ${story.city}`} />
        )}
        <div className={styles.byline}>
          {author.avatarUrl ? (
            <Image className={styles.avatar} src={author.avatarUrl} alt="" width={42} height={42} />
          ) : (
            <span className={styles.avatar} aria-hidden="true">
              {author.name.charAt(0).toUpperCase()}
            </span>
          )}
          <div className={styles.bylineText}>
            {story.sample || isPreview ? (
              <strong>{author.name}</strong>
            ) : (
              <Link className={styles.author} href={getCreatorPath(author.username)}>{author.name}</Link>
            )}
            {author.bio && <p className={styles.small}>{author.bio}</p>}
          </div>
          {author.id && !isPreview && <FollowButton userId={author.id} name={author.name} />}
        </div>
        {!isPreview && (
          <div className={styles.actions}>
            <OwnerSwitch
              authorId={author.id}
              owner={<Link className={styles.edit} href={getEditPath(story.id)}>Edit story</Link>}
            >
              {!story.sample && <SaveButton storyId={story.id} title={story.title} />}
            </OwnerSwitch>
            <ShareButton
              title={story.title}
              path={getStoryPath(author.username, story.slug)}
              storyId={story.sample ? undefined : story.id}
            />
            {cityPath && <Link href={cityPath}>More {story.city} stories</Link>}
          </div>
        )}
      </div>
    </header>
  )
}
