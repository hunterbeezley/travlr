import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import StoryBody from '@/components/story/StoryBody'
import StoryChapter from '@/components/story/StoryChapter'
import StoryCover from '@/components/story/StoryCover'
import StoryFacts from '@/components/story/StoryFacts'
import StoryFooter from '@/components/story/StoryFooter'
import StoryNav from '@/components/story/StoryNav'
import StoryView from '@/components/story/StoryView'
import { getStoryPath } from '@/lib/stories/links'
import { getPublishedStory } from '@/lib/stories/queries'

interface StoryPageProps {
  params: Promise<{ username: string; slug: string }>
}

// Render each story on first visit, then refresh it at most once a minute
export const revalidate = 60

export function generateStaticParams() {
  return []
}

async function loadStory(params: StoryPageProps['params']) {
  const { username, slug } = await params
  return getPublishedStory(decodeURIComponent(username), decodeURIComponent(slug))
}

export async function generateMetadata({ params }: StoryPageProps): Promise<Metadata> {
  const story = await loadStory(params)
  if (!story) return { title: 'Story not found | Travlr' }

  const path = getStoryPath(story.author.username, story.slug)
  const description = story.intro || `${story.author.name}'s places in ${story.city}`

  return {
    title: `${story.title} | Travlr`,
    description,
    alternates: { canonical: path },
    robots: story.sample ? { index: false } : undefined,
    openGraph: {
      type: 'article',
      siteName: 'Travlr',
      title: story.title,
      description,
      url: path,
    },
    twitter: { card: 'summary_large_image', title: story.title, description },
  }
}

export default async function StoryPage({ params }: StoryPageProps) {
  const story = await loadStory(params)
  if (!story) notFound()

  const places = story.chapters.map(({ id, placeName, neighborhood, location }) => ({
    id,
    placeName,
    neighborhood,
    location,
  }))

  return (
    <>
      <StoryNav />
      {!story.sample && <StoryFacts story={story} />}
      {!story.sample && <StoryView storyId={story.id} />}
      <main>
        <StoryCover story={story} />
        {story.chapters.length > 0 && (
          <StoryBody places={places} city={story.city}>
            {story.chapters.map((chapter, index) => (
              <StoryChapter
                key={chapter.id}
                chapter={chapter}
                number={index + 1}
                city={story.city}
                storyId={story.sample ? undefined : story.id}
              />
            ))}
          </StoryBody>
        )}
        <StoryFooter story={story} />
      </main>
    </>
  )
}
