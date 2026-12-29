import { notFound } from 'next/navigation'
import { countOf } from '@/components/story/share/drawing'
import { CARD_SIZE, CARD_TYPE, createShareCard } from '@/components/story/share/shareCard'
import { getStoryCard } from '@/lib/stories/city'

export const alt = 'A story on Travlr'
export const size = CARD_SIZE
export const contentType = CARD_TYPE

interface StoryCardProps {
  params: Promise<{ username: string; slug: string }>
}

export default async function StoryCard({ params }: StoryCardProps) {
  const { username, slug } = await params
  const story = await getStoryCard(decodeURIComponent(username), decodeURIComponent(slug))
  if (!story) notFound()

  const count = story.places.length
  return createShareCard({
    title: story.title,
    byline: `By ${story.authorName}${count > 0 ? `, ${countOf(count, 'place', 'places')} in ${story.city}` : ''}`,
    places: story.places.map(place => place.name),
    photoUrl: story.image?.src,
  })
}
