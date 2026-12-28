import { useEffect, useState } from 'react'
import { LAUNCH_CITY } from './draft'

const MIN_QUERY = 2
const DEBOUNCE_MS = 300

export interface GooglePlace {
  id: string
  name: string
  address: string
}

interface AutocompleteResponse {
  predictions?: { place_id: string; description: string }[]
}

/** Google's suggestions for what's being typed. Null results: nothing searched yet. */
export function usePlaceSearch(query: string) {
  const [results, setResults] = useState<GooglePlace[] | null>(null)
  const [hasError, setHasError] = useState(false)
  const input = query.trim()
  const isSearchable = input.length >= MIN_QUERY

  useEffect(() => {
    if (!isSearchable) return

    const controller = new AbortController()
    const timer = setTimeout(async () => {
      const params = new URLSearchParams({ input, location: LAUNCH_CITY.center, radius: '20000' })
      try {
        const response = await fetch(`/api/google-places/autocomplete?${params}`, {
          signal: controller.signal,
        })
        if (!response.ok) throw new Error(`Place search returned ${response.status}`)
        const { predictions = [] } = (await response.json()) as AutocompleteResponse
        setHasError(false)
        setResults(
          predictions
            .filter(prediction => prediction.place_id)
            .map(({ place_id, description }) => {
              const [name, ...address] = description.split(', ')
              return { id: place_id, name, address: address.join(', ') }
            })
        )
      } catch {
        if (!controller.signal.aborted) setHasError(true)
      }
    }, DEBOUNCE_MS)

    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [input, isSearchable])

  return { results: isSearchable ? results : null, hasError: isSearchable && hasError }
}
