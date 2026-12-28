'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import { LocateFixed } from 'lucide-react'
import Navbar from '@/components/Navbar'
import ProfileCompletion from '@/components/ProfileCompletion'
import { useAuth } from '@/hooks/useAuth'
import { LAUNCH_CITY } from '@/lib/stories/draft'
import { getCityPath } from '@/lib/stories/links'
import { loadLocations, loadMyStories, loadPlace } from '@/lib/stories/mapApi'
import { getMapPlaces, getMentions, type Locations, type MapStory } from '@/lib/stories/mapPlaces'
import type { Coordinates } from '@/lib/stories/types'
import type { GooglePlace } from '@/lib/stories/usePlaceSearch'
import MapCanvas from './MapCanvas'
import MapSearch from './MapSearch'
import PlaceCard from './PlaceCard'
import StoryShelf from './StoryShelf'
import styles from './StoriesMap.module.css'

const MAX_RECOMMENDED = 6
const CITY_PATH = getCityPath(LAUNCH_CITY.name) ?? '/'

interface StoriesMapProps {
  publicStories: MapStory[]
  publicLocations: Locations
}

export default function StoriesMap({ publicStories, publicLocations }: StoriesMapProps) {
  const { user, profile, loading, refreshProfile } = useAuth()
  const userId = user?.id ?? null
  const [loaded, setLoaded] = useState<{ userId: string; stories: MapStory[] } | null>(null)
  const [locations, setLocations] = useState(publicLocations)
  const [selected, setSelected] = useState<GooglePlace | null>(null)
  const [viewer, setViewer] = useState<Coordinates | null>(null)
  const [message, setMessage] = useState('')
  const [isMapDown, setIsMapDown] = useState(false)

  // Signing out hides the last person's drafts straight away
  const myStories = useMemo(
    () => (loaded && loaded.userId === userId ? loaded.stories : []),
    [loaded, userId]
  )
  const recommended = useMemo(() => {
    const ownIds = new Set(myStories.map(story => story.id))
    return publicStories.filter(story => !ownIds.has(story.id)).slice(0, MAX_RECOMMENDED)
  }, [publicStories, myStories])
  const stories = useMemo(() => [...myStories, ...recommended], [myStories, recommended])
  const places = useMemo(() => getMapPlaces(stories, locations), [stories, locations])

  const refreshMyStories = useCallback(async () => {
    if (!userId) return
    const mine = await loadMyStories(userId)
    const ids = mine.flatMap(story => story.places.map(place => place.googlePlaceId))
    const missing = [...new Set(ids)].filter((id): id is string => id !== null && !(id in publicLocations))
    const found = await loadLocations(missing)
    setLocations(current => ({ ...current, ...found }))
    setLoaded({ userId, stories: mine })
  }, [userId, publicLocations])

  useEffect(() => {
    refreshMyStories().catch(() => setMessage("Your stories didn't load. Refresh to try again."))
  }, [refreshMyStories])

  const handleSearchSelect = async (place: GooglePlace) => {
    setMessage('')
    setSelected(place)
    if (locations[place.id]) return
    const found = await loadLocations([place.id])
    if (found[place.id]) setLocations(current => ({ ...current, ...found }))
    else setMessage("We couldn't find that place on the map.")
  }

  const handleMapSelect = useCallback(async (id: string, location: Coordinates) => {
    setMessage('')
    // Places in a story already have a name, so there's no need to pay for one
    const known = getMentions(stories, id)[0]?.place
    if (known) return setSelected({ id, name: known.name, address: known.neighborhood })

    setSelected({ id, name: '', address: '' })
    setLocations(current => (current[id] ? current : { ...current, [id]: location }))
    try {
      const place = await loadPlace(id)
      setSelected(current => (current?.id === id ? place : current))
    } catch {
      setSelected(current => (current?.id === id ? null : current))
      setMessage("That place didn't load. Try again.")
    }
  }, [stories])

  const handleDismiss = useCallback(() => setSelected(null), [])
  const handleMapError = useCallback(() => setIsMapDown(true), [])

  const handleLocate = () => {
    if (!navigator.geolocation) return setMessage("This browser can't share your location.")
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => setViewer({ lat: coords.latitude, lng: coords.longitude }),
      () => setMessage("We couldn't get your location. Check that Travlr is allowed to use it.")
    )
  }

  return (
    <div className={styles.page} data-tabs={user ? '' : undefined}>
      {!loading && user && profile && !profile.username && (
        <ProfileCompletion onComplete={refreshProfile} />
      )}
      <Navbar />
      <main className={styles.map}>
        <h1 className={styles.hidden}>Map of {LAUNCH_CITY.name} stories</h1>
        {isMapDown ? (
          <p className={styles.mapDown}>The map isn&apos;t loading right now. You can still search and read stories.</p>
        ) : (
          <MapCanvas
            places={places}
            selectedId={selected?.id ?? null}
            selectedLocation={selected ? locations[selected.id] ?? null : null}
            viewer={viewer}
            onSelect={handleMapSelect}
            onDismiss={handleDismiss}
            onError={handleMapError}
          />
        )}
        <div className={styles.top}>
          <MapSearch
            stories={stories}
            cityPath={CITY_PATH}
            cityName={LAUNCH_CITY.name}
            onSelect={handleSearchSelect}
          />
          <button type="button" className={styles.locate} aria-label="Show where I am" onClick={handleLocate}>
            <LocateFixed size={20} aria-hidden />
          </button>
        </div>
        <div className={styles.panel}>
          {message && <p role="alert" className={styles.message}>{message}</p>}
          {selected ? (
            <PlaceCard
              key={selected.id}
              place={selected}
              mentions={getMentions(stories, selected.id)}
              userId={userId}
              myStories={myStories}
              city={LAUNCH_CITY.name}
              onAdded={refreshMyStories}
              onClose={handleDismiss}
            />
          ) : (
            <StoryShelf
              stories={recommended}
              hasOwnPlaces={places.some(place => place.isMine)}
              cityPath={CITY_PATH}
            />
          )}
        </div>
      </main>
    </div>
  )
}
