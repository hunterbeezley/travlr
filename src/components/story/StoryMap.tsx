'use client'

import { useEffect, useRef } from 'react'
import { Status, Wrapper } from '@googlemaps/react-wrapper'
import type { StoryPlace } from './StoryBody'

const PLACE_ZOOM = 14
const INK = '#111213'
const BLUE = '#1746d1'

// The story's own places should be the only ones competing for attention
const MAP_STYLES: google.maps.MapTypeStyle[] = [
  { featureType: 'poi.business', stylers: [{ visibility: 'off' }] },
  { featureType: 'transit', elementType: 'labels.icon', stylers: [{ visibility: 'off' }] },
]

interface StoryMapProps {
  places: StoryPlace[]
  activeIndex: number
  onError: () => void
}

function getMarkerOptions(index: number, isActive: boolean): google.maps.MarkerOptions {
  return {
    label: { text: String(index + 1), color: '#ffffff', fontWeight: '600', fontSize: '13px' },
    icon: {
      path: google.maps.SymbolPath.CIRCLE,
      scale: isActive ? 17 : 12,
      fillColor: isActive ? BLUE : INK,
      fillOpacity: 1,
      strokeColor: '#ffffff',
      strokeWeight: 2,
    },
    zIndex: isActive ? 2 : 1,
  }
}

function MapCanvas({ places, activeIndex }: Omit<StoryMapProps, 'onError'>) {
  const containerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<google.maps.Map | null>(null)
  const markersRef = useRef<Map<number, google.maps.Marker>>(new Map())

  useEffect(() => {
    if (!containerRef.current) return

    const markers = markersRef.current
    const map = new google.maps.Map(containerRef.current, {
      center: places.find(place => place.location)?.location,
      zoom: PLACE_ZOOM,
      disableDefaultUI: true,
      gestureHandling: 'cooperative',
      keyboardShortcuts: false,
      styles: MAP_STYLES,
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
          ...getMarkerOptions(index, false),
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
    markersRef.current.forEach((marker, index) => {
      marker.setOptions(getMarkerOptions(index, index === activeIndex))
    })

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
