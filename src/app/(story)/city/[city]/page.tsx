import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import CityPage from '@/components/story/city/CityPage'
import { LAUNCH_CITY } from '@/lib/stories/draft'

interface CityPageProps {
  params: Promise<{ city: string }>
}

// Render on first visit, then refresh at most once a minute
export const revalidate = 60

export function generateStaticParams() {
  return []
}

export async function generateMetadata({ params }: CityPageProps): Promise<Metadata> {
  if ((await params).city !== LAUNCH_CITY.slug) return { title: 'City not found | Travlr' }

  const title = `Where locals go in ${LAUNCH_CITY.name}`
  const description = `Find places to eat, drink and visit in ${LAUNCH_CITY.name}, picked by people who know it.`
  const path = `/city/${LAUNCH_CITY.slug}`
  return {
    title: `${title} | Travlr`,
    description,
    alternates: { canonical: path },
    openGraph: { type: 'website', siteName: 'Travlr', title, description, url: path },
    twitter: { card: 'summary_large_image', title, description },
  }
}

export default async function CityRoute({ params }: CityPageProps) {
  if ((await params).city !== LAUNCH_CITY.slug) notFound()
  return <CityPage />
}
