'use client'

import { useDeferredValue, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import { searchCity, type CityStory } from '@/lib/stories/search'
import FollowedStories from './FollowedStories'
import SearchResults from './SearchResults'
import StoryTile from './StoryTile'
import styles from './City.module.css'

// Safari refuses more than 100 address changes in 30 seconds
const ADDRESS_DELAY_MS = 400

interface CityBrowserProps {
  stories: CityStory[]
  city: string
  /** Adds a section for the people you follow */
  isHome?: boolean
}

export function CityStories({ stories }: { stories: CityStory[] }) {
  if (stories.length === 0) {
    return (
      <div className={styles.empty}>
        <h2>No stories yet</h2>
        <p>Know a few places worth sharing? Write the first one.</p>
        <Link className={styles.button} href="/write">Write a story</Link>
      </div>
    )
  }

  return (
    <div className={styles.grid}>
      {stories.map((story, index) => (
        <StoryTile key={story.id} story={story} isLead={index === 0 && story.image !== null} />
      ))}
    </div>
  )
}

export default function CityBrowser({ stories, city, isHome = false }: CityBrowserProps) {
  const [query, setQuery] = useState(useSearchParams().get('q') ?? '')
  const deferredQuery = useDeferredValue(query.trim())
  const results = useMemo(() => searchCity(stories, deferredQuery), [stories, deferredQuery])

  // Keep the search in the address so it survives opening a story and
  // coming back, and can be shared
  useEffect(() => {
    const timer = setTimeout(() => {
      const url = new URL(window.location.href)
      if (query.trim()) url.searchParams.set('q', query.trim())
      else url.searchParams.delete('q')
      if (url.href !== window.location.href) window.history.replaceState(null, '', url)
    }, ADDRESS_DELAY_MS)
    return () => clearTimeout(timer)
  }, [query])

  return (
    <>
      <form role="search" className={styles.search} onSubmit={event => {
        event.preventDefault()
        // Puts the phone keyboard away so the results are visible
        if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
      }}>
        <input
          type="search"
          aria-label={`Search places and stories in ${city}`}
          placeholder="Search places and stories"
          value={query}
          maxLength={100}
          autoComplete="off"
          enterKeyHint="search"
          onChange={event => setQuery(event.target.value)}
        />
      </form>
      {deferredQuery ? (
        <SearchResults query={deferredQuery} results={results} onClear={() => setQuery('')} />
      ) : (
        <>
          {isHome && <FollowedStories />}
          <CityStories stories={stories} />
        </>
      )}
    </>
  )
}
