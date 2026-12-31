export interface StoryImage {
  src: string
  alt: string
}

export interface Coordinates {
  lat: number
  lng: number
}

export interface StoryChapter {
  id: string
  placeName: string
  neighborhood: string
  body: string
  whatToGet: string
  bestTime: string
  googlePlaceId: string | null
  /** Null when the location is unknown or could not be looked up */
  location: Coordinates | null
  images: StoryImage[]
}

export interface StoryAuthor {
  /** Null for the sample story, which has no account behind it */
  id: string | null
  username: string
  name: string
  bio: string | null
  avatarUrl: string | null
}

export interface StoryCredit {
  title: string
  author: string
  url: string
}

export interface Story {
  id: string
  slug: string
  title: string
  intro: string
  city: string
  cover: StoryImage | null
  /** Missing on the sample story and previews */
  publishedAt?: string
  updatedAt?: string
  author: StoryAuthor
  chapters: StoryChapter[]
  /** Set only on the sample story */
  sample?: { credits: StoryCredit[] }
}
