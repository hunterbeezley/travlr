import { Suspense } from 'react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import CityBrowser, { CityStories } from '@/components/story/city/CityBrowser'
import styles from '@/components/story/city/City.module.css'
import { getCityStories } from '@/lib/stories/city'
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
    openGraph: { type: 'website', siteName: 'Travlr', title, description, url: path, images: ['/og-image.png'] },
    twitter: { card: 'summary_large_image', title, description, images: ['/og-image.png'] },
  }
}

export default async function CityPage({ params }: CityPageProps) {
  if ((await params).city !== LAUNCH_CITY.slug) notFound()
  const stories = await getCityStories(LAUNCH_CITY.name)

  return (
    <main className={styles.page}>
      <nav className={styles.nav} aria-label="Travlr">
        {/* Plain links: the main app has its own root layout */}
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
        <a className={styles.brand} href="/">Travlr</a>
        { }
        <a href="/map">Map</a>
        <Link href="/write">Write</Link>
      </nav>
      <header className={styles.header}>
        <h1>{LAUNCH_CITY.name}</h1>
        <p>Places worth your time, picked by people who know the city.</p>
      </header>
      {/* The search comes from the address, which only the browser knows */}
      <Suspense fallback={<CityStories stories={stories} />}>
        <CityBrowser stories={stories} city={LAUNCH_CITY.name} />
      </Suspense>
    </main>
  )
}
