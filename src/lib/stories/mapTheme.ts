/**
 * Colors for Google maps. Google draws markers itself, so they can't read
 * the CSS variables in theme.css; these values mirror them. Keep both in step.
 */

export interface MapTheme {
  isDark: boolean
  styles: google.maps.MapTypeStyle[]
  /** Places in a story: the signature stop color */
  stop: string
  onStop: string
  /** Your own places */
  ink: string
  onInk: string
  /** You are here */
  blue: string
  /** The ring that lifts a marker off the map */
  ring: string
}

// Quiet the map so the story's own places are the ones you notice
const QUIET: google.maps.MapTypeStyle[] = [
  { featureType: 'poi.business', stylers: [{ visibility: 'off' }] },
  { featureType: 'transit', elementType: 'labels.icon', stylers: [{ visibility: 'off' }] },
]

const DARK: google.maps.MapTypeStyle[] = [
  { elementType: 'geometry', stylers: [{ color: '#1d1f21' }] },
  { elementType: 'labels.text.fill', stylers: [{ color: '#a9adb1' }] },
  { elementType: 'labels.text.stroke', stylers: [{ color: '#121314' }] },
  { featureType: 'road', elementType: 'geometry', stylers: [{ color: '#2c2f32' }] },
  { featureType: 'road.highway', elementType: 'geometry', stylers: [{ color: '#3a3d41' }] },
  { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#0e1a24' }] },
  { featureType: 'poi.park', elementType: 'geometry', stylers: [{ color: '#18241c' }] },
  { featureType: 'administrative', elementType: 'geometry.stroke', stylers: [{ color: '#34373a' }] },
]

export function getMapTheme(): MapTheme {
  const isDark = typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches
  return isDark
    ? {
        isDark,
        styles: [...DARK, ...QUIET],
        stop: '#ff8a65',
        onStop: '#1b0a04',
        ink: '#f3f3f1',
        onInk: '#121314',
        blue: '#8fabff',
        ring: '#121314',
      }
    : {
        isDark,
        styles: QUIET,
        stop: '#d4431c',
        onStop: '#ffffff',
        ink: '#111213',
        onInk: '#ffffff',
        blue: '#1746d1',
        ring: '#ffffff',
      }
}

/** A rounded square, so your own places differ by shape and not color alone */
export const SQUARE_PATH = 'M -7 -4 Q -7 -7 -4 -7 L 4 -7 Q 7 -7 7 -4 L 7 4 Q 7 7 4 7 L -4 7 Q -7 7 -7 4 Z'

/**
 * The dashed route between a story's stops, in order: the same line that
 * joins the numbers in the story itself. Returns null for a single stop.
 */
export function drawRoute(
  map: google.maps.Map,
  stops: google.maps.LatLngLiteral[],
  theme: MapTheme
): google.maps.Polyline | null {
  if (stops.length < 2) return null
  return new google.maps.Polyline({
    map,
    path: stops,
    clickable: false,
    strokeOpacity: 0,
    zIndex: 0,
    // Google has no dashed stroke; a repeated short line draws one
    icons: [
      {
        icon: { path: 'M 0,-1 0,1', strokeColor: theme.stop, strokeOpacity: 0.85, strokeWeight: 3, scale: 3 },
        offset: '0',
        repeat: '14px',
      },
    ],
  })
}
