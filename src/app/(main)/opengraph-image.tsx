import { CARD_SIZE, CARD_TYPE, createShareCard } from '@/components/story/share/shareCard'

export const alt = 'Travlr, places from people who know the city'
export const size = CARD_SIZE
export const contentType = CARD_TYPE

export default function SiteCard() {
  return createShareCard({
    title: 'Places locals would send a friend',
    byline: 'Read stories by people who know the city',
  })
}
