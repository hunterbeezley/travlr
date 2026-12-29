'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import dynamic from 'next/dynamic'
import { Maximize2, Minimize2 } from 'lucide-react'
import type { StoryChapter } from '@/lib/stories/types'
import styles from './Story.module.css'

const StoryMap = dynamic(() => import('./StoryMap'), { ssr: false })

export type StoryPlace = Pick<StoryChapter, 'id' | 'placeName' | 'neighborhood' | 'location'>

interface StoryBodyProps {
  places: StoryPlace[]
  city: string
  children: React.ReactNode
}

/** Chapters beside a map that highlights whichever place is being read */
export default function StoryBody({ places, city, children }: StoryBodyProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const [activeIndex, setActiveIndex] = useState(0)
  const [isNear, setIsNear] = useState(false)
  const [mapFailed, setMapFailed] = useState(false)
  // Phones: the strip along the bottom opens into a bigger map
  const [isExpanded, setIsExpanded] = useState(false)

  const handleMapError = useCallback(() => setMapFailed(true), [])

  const hasLocations = places.some(place => place.location)
  const active = places[activeIndex]

  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    const chapterObserver = new IntersectionObserver(
      entries => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setActiveIndex(Number((entry.target as HTMLElement).dataset.chapter))
          }
        }
      },
      { rootMargin: '-40% 0px -50% 0px' }
    )
    container.querySelectorAll('[data-chapter]').forEach(chapter => chapterObserver.observe(chapter))

    // Google charges per map load, so wait until the reader reaches the places
    const nearObserver = new IntersectionObserver(
      entries => {
        if (entries.some(entry => entry.isIntersecting)) {
          setIsNear(true)
          nearObserver.disconnect()
        }
      },
      { rootMargin: '0px 0px -25% 0px' }
    )
    nearObserver.observe(container)

    return () => {
      chapterObserver.disconnect()
      nearObserver.disconnect()
    }
  }, [])

  const showMap = hasLocations && !mapFailed

  return (
    <div ref={containerRef} className={showMap ? styles.body : styles.bodyPlain}>
      <div className={styles.chapters}>{children}</div>
      {showMap && (
        <aside
          className={styles.map}
          aria-label={`Map of places in ${city}`}
          data-expanded={isExpanded ? '' : undefined}
        >
          <div className={styles.mapCanvas} id="story-map">
            {isNear && (
              <StoryMap places={places} activeIndex={activeIndex} onError={handleMapError} />
            )}
          </div>
          <div className={styles.mapLabel}>
            <span className={styles.stop} aria-hidden="true">{activeIndex + 1}</span>
            <div>
              <strong>{active.placeName}</strong>
              {active.neighborhood && <span className={styles.small}>{active.neighborhood}</span>}
            </div>
            <button
              type="button"
              className={styles.mapToggle}
              aria-expanded={isExpanded}
              aria-controls="story-map"
              aria-label={isExpanded ? 'Make the map smaller' : 'Make the map bigger'}
              onClick={() => setIsExpanded(!isExpanded)}
            >
              {isExpanded ? <Minimize2 size={18} aria-hidden /> : <Maximize2 size={18} aria-hidden />}
            </button>
          </div>
        </aside>
      )}
    </div>
  )
}
