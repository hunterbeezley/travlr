'use client'

import { X } from 'lucide-react'
import { getChapterAnchor, getMapsUrl, getStoryPath } from '@/lib/stories/links'
import type { MapStory, Mention } from '@/lib/stories/mapPlaces'
import type { GooglePlace } from '@/lib/stories/usePlaceSearch'
import MapsLink from '../MapsLink'
import AddToStory from './AddToStory'
import styles from './StoriesMap.module.css'

interface PlaceCardProps {
  place: GooglePlace
  mentions: Mention[]
  userId: string | null
  myStories: MapStory[]
  city: string
  onAdded: () => Promise<void>
  onClose: () => void
}

function MentionItem({ mention }: { mention: Mention }) {
  const { story, place } = mention
  return (
    <li>
      {place.notes && <p className={styles.notes}>{place.notes}</p>}
      {story.isPublished && (
        <a href={`${getStoryPath(story.username, story.slug)}#${getChapterAnchor(place.id)}`}>
          Read {story.title}
        </a>
      )}
      {story.isMine && (
        <a href={`/write/${story.id}`}>{story.isPublished ? 'Edit' : `Edit draft: ${story.title}`}</a>
      )}
      {!story.isMine && <span className={styles.soft}>By {story.authorName}</span>}
    </li>
  )
}

export default function PlaceCard(props: PlaceCardProps) {
  const { place, mentions, userId, myStories, city, onAdded, onClose } = props
  const mapsUrl = getMapsUrl({ placeName: place.name, googlePlaceId: place.id }, city)

  return (
    <section className={styles.card} aria-label={place.name || 'Place'} aria-busy={!place.name}>
      <div className={styles.cardHeader}>
        {place.name ? <h2>{place.name}</h2> : <p className={styles.soft}>Finding this place…</p>}
        <button type="button" className={styles.close} aria-label="Close" onClick={onClose}>
          <X size={20} aria-hidden />
        </button>
      </div>
      {place.address && <p className={styles.soft}>{place.address}</p>}
      {mentions.length > 0 && (
        <ul className={styles.mentions}>
          {mentions.map(mention => <MentionItem key={mention.place.id} mention={mention} />)}
        </ul>
      )}
      {place.name && (
        <div className={styles.actions}>
          <AddToStory place={place} userId={userId} myStories={myStories} onAdded={onAdded} />
          {mapsUrl && (
            <MapsLink href={mapsUrl}>Hours and directions in Google Maps</MapsLink>
          )}
        </div>
      )}
    </section>
  )
}
