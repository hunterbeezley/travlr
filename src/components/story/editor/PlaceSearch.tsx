'use client'

import { useState } from 'react'
import { usePlaceSearch, type GooglePlace } from '@/lib/stories/usePlaceSearch'
import styles from './Editor.module.css'

interface PlaceSearchProps {
  label: string
  onSelect: (place: GooglePlace) => void
}

export default function PlaceSearch({ label, onSelect }: PlaceSearchProps) {
  const [query, setQuery] = useState('')
  const { results, hasError } = usePlaceSearch(query)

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
          onChange={event => setQuery(event.target.value)}
        />
      </label>
      {hasError && (
        <p role="alert" className={styles.error}>
          Search isn&apos;t working right now. Try again in a minute.
        </p>
      )}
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
