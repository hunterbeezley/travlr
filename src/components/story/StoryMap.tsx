'use client'

import { useEffect, useRef } from 'react'
import { Status, Wrapper } from '@googlemaps/react-wrapper'
import { getMapTheme, type MapTheme } from '@/lib/stories/mapTheme'
import type { StoryPlace } from './StoryBody'

const PLACE_ZOOM = 14

interface StoryMapProps {
  places: StoryPlace[]
  activeIndex: number
  onError: () => void
}

/** Numbered stops, like the ones beside each place in the story */
function getMarkerOptions(theme: MapTheme, index: number, isActive: boolean): google.maps.MarkerOptions {
  return {
    label: {
      text: String(index + 1),
      color: isActive ? theme.onStop : theme.onInk,
      fontWeight: '600',
      fontSize: isActive ? '15px' : '13px',
    },
    icon: {
      path: google.maps.SymbolPath.CIRCLE,
      scale: isActive ? 17 : 12,
      fillColor: isActive ? theme.stop : theme.ink,
      fillOpacity: 1,
      strokeColor: theme.ring,
      strokeWeight: 2.5,
    },
    zIndex: isActive ? 2 : 1,
  }
}

function MapCanvas({ places, activeIndex }: Omit<StoryMapProps, 'onError'>) {
  const containerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<google.maps.Map | null>(null)
  const markersRef = useRef<Map<number, google.maps.Marker>>(new Map())
  const themeRef = useRef<MapTheme | null>(null)

  useEffect(() => {
    if (!containerRef.current) return

    const markers = markersRef.current
    const theme = getMapTheme()
    themeRef.current = theme
    const map = new google.maps.Map(containerRef.current, {
      center: places.find(place => place.location)?.location,
      zoom: PLACE_ZOOM,
      disableDefaultUI: true,
      gestureHandling: 'cooperative',
      keyboardShortcuts: false,
      styles: theme.styles,
      backgroundColor: theme.isDark ? '#1d1f21' : undefined,
    })
    mapRef.current = map

    places.forEach((place, index) => {
      if (!place.location) return
      markers.set(
        index,
        new google.maps.Marker({
          map,
          position: place.location,
          title: place.placeName,
          ...getMarkerOptions(theme, index, false),
        })
      )
    })

    return () => {
      markers.forEach(marker => marker.setMap(null))
      markers.clear()
      mapRef.current = null
    }
  }, [places])

  useEffect(() => {
    const theme = themeRef.current
    if (theme) {
      markersRef.current.forEach((marker, index) => {
        marker.setOptions(getMarkerOptions(theme, index, index === activeIndex))
      })
    }

    const location = places[activeIndex]?.location
    if (!mapRef.current || !location) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      mapRef.current.setCenter(location)
    } else {
      mapRef.current.panTo(location)
    }
  }, [places, activeIndex])

  return <div ref={containerRef} style={{ width: '100%', height: '100%' }} />
}

export default function StoryMap({ places, activeIndex, onError }: StoryMapProps) {
  // Google reports a rejected key through this global, not the loader
  useEffect(() => {
    const target = window as Window & { gm_authFailure?: () => void }
    target.gm_authFailure = onError
    return () => {
      delete target.gm_authFailure
    }
  }, [onError])

  return (
    <Wrapper
      apiKey={process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY ?? ''}
      callback={status => {
        if (status === Status.FAILURE) onError()
      }}
    >
      <MapCanvas places={places} activeIndex={activeIndex} />
    </Wrapper>
  )
}
