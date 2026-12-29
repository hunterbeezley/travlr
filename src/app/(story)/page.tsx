import type { Metadata } from 'next'
import CityPage from '@/components/story/city/CityPage'
import { LAUNCH_CITY } from '@/lib/stories/draft'

// Render on first visit, then refresh at most once a minute
export const revalidate = 60

const title = `Travlr - Where locals go in ${LAUNCH_CITY.name}`
const description = "Stories by locals about the places they'd send a friend."

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: '/' },
  openGraph: { type: 'website', siteName: 'Travlr', title, description, url: '/' },
  twitter: { card: 'summary_large_image', title, description },
}

/** The front door leads with stories. The map is one tap away. */
export default function HomePage() {
  return <CityPage isHome />
}
