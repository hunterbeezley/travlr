'use client'

import { useEffect, useState } from 'react'
import { LAUNCH_CITY } from '@/lib/stories/draft'
import styles from './Editor.module.css'

const MIN_QUERY = 2
const DEBOUNCE_MS = 300

interface Place {
  id: string
  name: string
  address: string
}

interface AutocompleteResponse {
  predictions?: { place_id: string; description: string }[]
}

interface PlaceSearchProps {
  label: string
  onSelect: (place: Place) => void
}

export default function PlaceSearch({ label, onSelect }: PlaceSearchProps) {
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<Place[] | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    const input = query.trim()
    if (input.length < MIN_QUERY) return

    const controller = new AbortController()
    const timer = setTimeout(async () => {
      const params = new URLSearchParams({ input, location: LAUNCH_CITY.center, radius: '20000' })
      try {
        const response = await fetch(`/api/google-places/autocomplete?${params}`, {
          signal: controller.signal,
        })
        if (!response.ok) throw new Error(`Place search returned ${response.status}`)
        const { predictions = [] } = (await response.json()) as AutocompleteResponse
        setError('')
        setResults(
          predictions
            .filter(prediction => prediction.place_id)
            .map(({ place_id, description }) => {
              const [name, ...address] = description.split(', ')
              return { id: place_id, name, address: address.join(', ') }
            })
        )
      } catch {
        if (!controller.signal.aborted) setError("Search isn't working right now. Try again in a minute.")
      }
    }, DEBOUNCE_MS)

    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [query])

  const handleQuery = (value: string) => {
    setQuery(value)
    if (value.trim().length < MIN_QUERY) setResults(null)
  }

  return (
    <div className={styles.search}>
      <label className={styles.field}>
        <span>{label}</span>
        <input
          type="search"
          value={query}
          maxLength={200}
          autoComplete="off"
          placeholder="Search by name"
          onChange={event => handleQuery(event.target.value)}
        />
      </label>
      {error && <p role="alert" className={styles.error}>{error}</p>}
      {results && results.length === 0 && (
        <p role="status" className={styles.hint}>No matches. Try adding the street name.</p>
      )}
      {results && results.length > 0 && (
        <>
          <ul className={styles.results}>
            {results.map(place => (
              <li key={place.id}>
                <button
                  type="button"
                  onClick={() => {
                    onSelect(place)
                    setQuery('')
                    setResults(null)
                  }}
                >
                  <strong>{place.name}</strong>
                  <span className={styles.hint}>{place.address}</span>
                </button>
              </li>
            ))}
          </ul>
          {/* Google requires its name beside results shown without a map */}
          <p className={styles.hint} translate="no">Google Maps</p>
        </>
      )}
    </div>
  )
}
