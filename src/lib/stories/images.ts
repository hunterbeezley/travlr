import type { StoryImage } from './types'

const IMAGE_BUCKET = 'travlr-images'

export function toImage(path: string, alt: string): StoryImage {
  const encodedPath = path.split('/').map(encodeURIComponent).join('/')
  return {
    src: `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/${IMAGE_BUCKET}/${encodedPath}`,
    alt,
  }
}

/**
 * Null unless the picture is one of our own uploads. People can put any
 * address in their profile, and pages shouldn't fetch from just anywhere.
 */
export function getAvatarUrl(url: string | null): string | null {
  const uploads = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/${IMAGE_BUCKET}/`
  return url?.startsWith(uploads) && !url.includes('..') ? url : null
}
