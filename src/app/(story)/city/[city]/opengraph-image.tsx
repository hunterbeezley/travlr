import { notFound } from 'next/navigation'
import { CARD_SIZE, CARD_TYPE, createShareCard } from '@/components/story/share/shareCard'
import { getCityStories } from '@/lib/stories/city'
import { LAUNCH_CITY } from '@/lib/stories/draft'

export const alt = `Places in ${LAUNCH_CITY.name}, picked by people who know the city`
export const size = CARD_SIZE
export const contentType = CARD_TYPE

const RECENT = 10

export default async function CityCard({ params }: { params: Promise<{ city: string }> }) {
  if ((await params).city !== LAUNCH_CITY.slug) notFound()
  const stories = await getCityStories(LAUNCH_CITY.name, RECENT)
  return createShareCard({
    title: LAUNCH_CITY.name,
    byline: 'Places worth your time, picked by people who know the city',
    photoUrl: stories.find(story => story.image)?.image?.src,
  })
}
