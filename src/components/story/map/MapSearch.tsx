'use client'

import { useMemo, useState } from 'react'
import { Search } from 'lucide-react'
import { getStoryPath } from '@/lib/stories/links'
import type { MapStory } from '@/lib/stories/mapPlaces'
import { searchCity } from '@/lib/stories/search'
import { usePlaceSearch, type GooglePlace } from '@/lib/stories/usePlaceSearch'
import styles from './StoriesMap.module.css'

const MAX_STORIES = 3

interface MapSearchProps {
  stories: MapStory[]
  cityPath: string
  cityName: string
  onSelect: (place: GooglePlace) => void
}

export default function MapSearch({ stories, cityPath, cityName, onSelect }: MapSearchProps) {
  const [query, setQuery] = useState('')
  const { results, hasError } = usePlaceSearch(query)
  const published = useMemo(() => stories.filter(story => story.isPublished), [stories])
  const matches = useMemo(
    () => searchCity(published, query).stories.slice(0, MAX_STORIES),
    [published, query]
  )

  return (
    <div className={styles.search}>
      <form
        role="search"
        className={styles.searchBar}
        onSubmit={event => {
          event.preventDefault()
          if (results?.[0]) {
            onSelect(results[0])
            setQuery('')
          }
        }}
      >
        <Search size={20} aria-hidden />
        <input
          type="search"
          aria-label="Search for a place"
          placeholder="Search for a place"
          value={query}
          maxLength={200}
          autoComplete="off"
          onChange={event => setQuery(event.target.value)}
        />
      </form>
      {(results || hasError) && (
        <div className={styles.results}>
          {hasError && <p role="alert">Search isn&apos;t working right now. Try again in a minute.</p>}
          {results?.length === 0 && <p role="status">No places found. Try adding the street name.</p>}
          {results && results.length > 0 && (
            <ul>
              {results.map(place => (
                <li key={place.id}>
                  <button
                    type="button"
                    onClick={() => {
                      onSelect(place)
                      setQuery('')
                    }}
                  >
                    <strong>{place.name}</strong>
                    <span>{place.address}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          {matches.length > 0 && (
            <>
              <h2>Stories</h2>
              <ul>
                {matches.map(story => (
                  <li key={story.id}>
                    <a href={getStoryPath(story.username, story.slug)}>
                      <strong>{story.title}</strong>
                      <span>By {story.authorName}</span>
                    </a>
                  </li>
                ))}
              </ul>
            </>
          )}
          <a className={styles.searchAll} href={`${cityPath}?q=${encodeURIComponent(query.trim())}`}>
            Search all {cityName} stories
          </a>
        </div>
      )}
    </div>
  )
}
