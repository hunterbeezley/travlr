import type { StoryImage } from './types'

const IMAGE_BUCKET = 'travlr-images'

export function toImage(path: string, alt: string): StoryImage {
  const encodedPath = path.split('/').map(encodeURIComponent).join('/')
  return {
    src: `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/${IMAGE_BUCKET}/${encodedPath}`,
    alt,
  }
}
