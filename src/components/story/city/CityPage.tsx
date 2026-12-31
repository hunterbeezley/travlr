import { Suspense } from 'react'
import StoryNav from '@/components/story/StoryNav'
import { getCityStories } from '@/lib/stories/city'
import { LAUNCH_CITY } from '@/lib/stories/draft'
import CityBrowser, { CityStories } from './CityBrowser'
import styles from './City.module.css'

interface CityPageProps {
  /** The home page also says what Travlr is, for people arriving cold */
  isHome?: boolean
}

export default async function CityPage({ isHome = false }: CityPageProps) {
  const stories = await getCityStories(LAUNCH_CITY.name)

  return (
    <>
      <StoryNav />
      <main className={styles.page}>
        <header className={styles.header}>
          <h1>{LAUNCH_CITY.name}</h1>
          <p>
            {isHome
              ? "Travlr is where locals share the places they'd send a friend. Pick a story, then follow its stops."
              : "The places locals would send a friend, one story at a time."}
          </p>
        </header>
        {/* The search comes from the address, which only the browser knows */}
        <Suspense fallback={<CityStories stories={stories} />}>
          <CityBrowser stories={stories} city={LAUNCH_CITY.name} isHome={isHome} />
        </Suspense>
      </main>
    </>
  )
}
