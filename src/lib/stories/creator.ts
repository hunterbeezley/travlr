import 'server-only'
import { cache } from 'react'
import { getProfileLinks, type LinkValues, type ProfileLink } from '@/lib/profileLinks'
import { CITY_STORY_COLUMNS, toCityStory, type CityStoryRow } from './cityStory'
import { getAvatarUrl } from './images'
import { createPublicClient } from './publicClient'
import type { CityStory } from './search'
import type { StoryAuthor } from './types'

const MAX_STORIES = 200

export interface Creator extends StoryAuthor {
  links: ProfileLink[]
  stories: CityStory[]
}

interface CreatorRow extends LinkValues {
  id: string
  username: string
  full_name: string | null
  bio: string | null
  profile_image: string | null
}

/** A writer and their published stories, newest first. Null if there's no such person. */
export const getCreator = cache(async (username: string): Promise<Creator | null> => {
  const client = createPublicClient()
  const { data: person, error } = await client
    .from('users')
    .select('id, username, full_name, bio, profile_image, instagram, tiktok, youtube, website')
    .eq('username', username)
    .limit(1)
    .maybeSingle<CreatorRow>()
  if (error) throw new Error(`Failed to load creator: ${error.message}`)
  if (!person) return null

  const { data: stories, error: storiesError } = await client
    .from('stories')
    .select(CITY_STORY_COLUMNS)
    .eq('user_id', person.id)
    .eq('status', 'published')
    .order('published_at', { ascending: false })
    .limit(MAX_STORIES)
    .overrideTypes<CityStoryRow[], { merge: false }>()
  if (storiesError) throw new Error(`Failed to load creator stories: ${storiesError.message}`)

  return {
    id: person.id,
    username: person.username,
    name: person.full_name || person.username,
    bio: person.bio,
    avatarUrl: getAvatarUrl(person.profile_image),
    links: getProfileLinks(person),
    stories: stories.map(toCityStory),
  }
})
