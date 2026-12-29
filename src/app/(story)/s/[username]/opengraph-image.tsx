import { notFound } from 'next/navigation'
import { countOf } from '@/components/story/share/drawing'
import { CARD_SIZE, CARD_TYPE, createShareCard } from '@/components/story/share/shareCard'
import { getCreator } from '@/lib/stories/creator'

export const alt = 'A writer on Travlr'
export const size = CARD_SIZE
export const contentType = CARD_TYPE

export default async function CreatorCard({ params }: { params: Promise<{ username: string }> }) {
  const creator = await getCreator(decodeURIComponent((await params).username))
  if (!creator) notFound()

  const { stories, name } = creator
  return createShareCard({
    title: name,
    byline: stories.length > 0 ? `${countOf(stories.length, 'story', 'stories')} on Travlr` : 'On Travlr',
    places: stories.map(story => story.title),
    photoUrl: stories.find(story => story.image)?.image?.src,
  })
}
