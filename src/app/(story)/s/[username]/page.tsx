import type { Metadata } from 'next'
import Image from 'next/image'
import { notFound } from 'next/navigation'
import OwnerTools from '@/components/account/OwnerTools'
import FollowButton from '@/components/FollowButton'
import ShareButton from '@/components/story/share/ShareButton'
import StoryNav from '@/components/story/StoryNav'
import styles from '@/components/story/city/City.module.css'
import StoryTile from '@/components/story/city/StoryTile'
import { getCreator } from '@/lib/stories/creator'
import { getCreatorPath } from '@/lib/stories/links'

interface CreatorPageProps {
  params: Promise<{ username: string }>
}

// Render on first visit, then refresh at most once a minute
export const revalidate = 60

export function generateStaticParams() {
  return []
}

async function loadCreator(params: CreatorPageProps['params']) {
  return getCreator(decodeURIComponent((await params).username))
}

export async function generateMetadata({ params }: CreatorPageProps): Promise<Metadata> {
  const creator = await loadCreator(params)
  if (!creator) return { title: 'Writer not found | Travlr' }

  const title = `Stories by ${creator.name}`
  const description = creator.bio || `Places picked by ${creator.name} on Travlr.`
  const path = getCreatorPath(creator.username)
  return {
    title: `${title} | Travlr`,
    description,
    alternates: { canonical: path },
    robots: creator.stories.length === 0 ? { index: false } : undefined,
    openGraph: { type: 'profile', siteName: 'Travlr', title, description, url: path },
    twitter: { card: 'summary_large_image', title, description },
  }
}

export default async function CreatorPage({ params }: CreatorPageProps) {
  const creator = await loadCreator(params)
  if (!creator) notFound()
  const { name, bio, avatarUrl, links, stories } = creator

  return (
    <>
      <StoryNav />
      <main className={styles.page}>
        <header className={styles.creator}>
          {avatarUrl && <Image src={avatarUrl} alt="" width={88} height={88} preload />}
          <h1>{name}</h1>
          {bio && <p>{bio}</p>}
          {links.length > 0 && (
            <ul className={styles.creatorLinks} aria-label={`${name} elsewhere`}>
              {links.map(link => (
                <li key={link.href}>
                  <a href={link.href} target="_blank" rel="noopener ugc">{link.label}</a>
                </li>
              ))}
            </ul>
          )}
          <div className={styles.creatorActions}>
            {creator.id && <FollowButton userId={creator.id} name={name} />}
            <ShareButton title={`Stories by ${name}`} path={getCreatorPath(creator.username)} />
            {creator.id && <OwnerTools ownerId={creator.id} />}
          </div>
        </header>
        {stories.length === 0 ? (
          <p className={styles.soft}>{name} hasn&apos;t published a story yet.</p>
        ) : (
          <div className={styles.grid}>
            {stories.map((story, index) => (
              <StoryTile
                key={story.id}
                story={story}
                isLead={index === 0 && story.image !== null}
                showAuthor={false}
              />
            ))}
          </div>
        )}
      </main>
    </>
  )
}
