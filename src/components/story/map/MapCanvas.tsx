'use client'

import { useEffect, useRef } from 'react'
import { Status, Wrapper } from '@googlemaps/react-wrapper'
import { LAUNCH_CITY } from '@/lib/stories/draft'
import type { MapPlace } from '@/lib/stories/mapPlaces'
import type { Coordinates } from '@/lib/stories/types'

const CITY_ZOOM = 12
const PLACE_ZOOM = 15
const EDGE_PADDING = 72

// Marker colors can't be CSS variables: Google draws them itself
const BLUE = '#1746d1'
const INK = '#111213'

interface MapCanvasProps {
  places: MapPlace[]
  selectedId: string | null
  /** Where the selected place is, once known */
  selectedLocation: Coordinates | null
  viewer: Coordinates | null
  onSelect: (googlePlaceId: string, location: Coordinates) => void
  onDismiss: () => void
  onError: () => void
}

function getMarkerIcon(isMine: boolean, isSelected: boolean): google.maps.Symbol {
  return {
    path: google.maps.SymbolPath.CIRCLE,
    scale: isSelected ? 13 : 9,
    fillColor: isMine ? BLUE : INK,
    fillOpacity: 1,
    strokeColor: '#ffffff',
    strokeWeight: isSelected ? 4 : 2.5,
  }
}

function getStartView(): { center: Coordinates; zoom: number } {
  const [lat, lng] = LAUNCH_CITY.center.split(',').map(Number)
  return { center: { lat, lng }, zoom: CITY_ZOOM }
}

function Canvas(props: Omit<MapCanvasProps, 'onError'>) {
  const { places, selectedId, selectedLocation, viewer, onSelect, onDismiss } = props
  const containerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<google.maps.Map | null>(null)
  // Stop choosing the view once the reader has started moving around
  const hasMovedRef = useRef(false)

  useEffect(() => {
    if (!containerRef.current) return
    const map = new google.maps.Map(containerRef.current, {
      ...getStartView(),
      disableDefaultUI: true,
      zoomControl: window.matchMedia('(min-width: 768px)').matches,
      gestureHandling: 'greedy',
      styles: [{ featureType: 'transit', elementType: 'labels.icon', stylers: [{ visibility: 'off' }] }],
    })
    map.addListener('dragstart', () => {
      hasMovedRef.current = true
    })
    mapRef.current = map
    return () => {
      google.maps.event.clearInstanceListeners(map)
      mapRef.current = null
    }
  }, [])

  // Google's own places are tappable. Our card replaces its popup.
  useEffect(() => {
    const listener = mapRef.current?.addListener(
      'click',
      (event: google.maps.MapMouseEvent | google.maps.IconMouseEvent) => {
        const placeId = 'placeId' in event ? event.placeId : null
        if (!placeId || !event.latLng) return onDismiss()
        event.stop()
        hasMovedRef.current = true
        onSelect(placeId, event.latLng.toJSON())
      }
    )
    return () => listener?.remove()
  }, [onSelect, onDismiss])

  useEffect(() => {
    const map = mapRef.current
    if (!map) return
    const markers = places.map(place => {
      const isSelected = place.googlePlaceId === selectedId
      const marker = new google.maps.Marker({
        map,
        position: place.location,
        title: place.name,
        icon: getMarkerIcon(place.isMine, isSelected),
        zIndex: isSelected ? 3 : place.isMine ? 2 : 1,
      })
      marker.addListener('click', () => {
        hasMovedRef.current = true
        onSelect(place.googlePlaceId, place.location)
      })
      return marker
    })
    return () => markers.forEach(marker => marker.setMap(null))
  }, [places, selectedId, onSelect])

  // Start with the reader's own places in view, or everyone's if they have none
  useEffect(() => {
    const map = mapRef.current
    if (!map || hasMovedRef.current || places.length === 0) return
    const own = places.filter(place => place.isMine)
    const shown = own.length > 0 ? own : places
    if (shown.length === 1) {
      map.setCenter(shown[0].location)
      map.setZoom(PLACE_ZOOM)
      return
    }
    const bounds = new google.maps.LatLngBounds()
    shown.forEach(place => bounds.extend(place.location))
    map.fitBounds(bounds, EDGE_PADDING)
  }, [places])

  // A place that isn't in any story yet gets a temporary marker
  const isInStory = places.some(place => place.googlePlaceId === selectedId)
  useEffect(() => {
    const map = mapRef.current
    if (!map || !selectedLocation) return
    hasMovedRef.current = true
    map.panTo(selectedLocation)
    if ((map.getZoom() ?? 0) < PLACE_ZOOM - 1) map.setZoom(PLACE_ZOOM)
    if (isInStory) return
    const marker = new google.maps.Marker({ map, position: selectedLocation, zIndex: 4 })
    return () => marker.setMap(null)
  }, [selectedLocation, isInStory])

  useEffect(() => {
    const map = mapRef.current
    if (!map || !viewer) return
    hasMovedRef.current = true
    map.panTo(viewer)
    map.setZoom(PLACE_ZOOM)
    const marker = new google.maps.Marker({
      map,
      position: viewer,
      title: 'You are here',
      clickable: false,
      icon: { ...getMarkerIcon(true, false), scale: 7, fillColor: '#1a73e8' },
    })
    return () => marker.setMap(null)
  }, [viewer])

  return <div ref={containerRef} style={{ width: '100%', height: '100%' }} />
}

export default function MapCanvas({ onError, ...props }: MapCanvasProps) {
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
      <Canvas {...props} />
    </Wrapper>
  )
}
