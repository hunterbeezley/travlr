import { logger } from '@/lib/logger'
import { supabase } from '@/lib/supabase'

const BUCKET = 'travlr-images'
const MAX_EDGE = 2000
const JPEG_QUALITY = 0.85

export function getPhotoUrl(path: string): string {
  return supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl
}

/**
 * Shrink a photo and re-encode it. Drawing it afresh also drops everything
 * the camera recorded, including where it was taken.
 */
async function preparePhoto(file: File): Promise<Blob> {
  const url = URL.createObjectURL(file)
  try {
    const image = new Image()
    image.src = url
    await image.decode()

    const scale = Math.min(1, MAX_EDGE / Math.max(image.naturalWidth, image.naturalHeight))
    const canvas = document.createElement('canvas')
    canvas.width = Math.round(image.naturalWidth * scale)
    canvas.height = Math.round(image.naturalHeight * scale)

    const context = canvas.getContext('2d')
    if (!context) throw new Error('Canvas is unavailable')
    // JPEG has no transparency
    context.fillStyle = '#ffffff'
    context.fillRect(0, 0, canvas.width, canvas.height)
    context.drawImage(image, 0, 0, canvas.width, canvas.height)

    return await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        blob => (blob ? resolve(blob) : reject(new Error('Could not encode photo'))),
        'image/jpeg',
        JPEG_QUALITY
      )
    })
  } finally {
    URL.revokeObjectURL(url)
  }
}

/** Upload a photo to the author's own folder and return its storage path */
export async function uploadPhoto(file: File, userId: string): Promise<string> {
  const photo = await preparePhoto(file)
  const path = `${userId}/pins/${crypto.randomUUID()}.jpg`
  const { error } = await supabase.storage
    .from(BUCKET)
    .upload(path, photo, { contentType: 'image/jpeg', cacheControl: '31536000' })
  if (error) {
    logger.error('Failed to upload photo:', error.message)
    throw new Error('Failed to upload photo')
  }
  return path
}

/** Clean up files no story uses any more. A leftover file is harmless. */
export async function removePhotos(paths: string[]): Promise<void> {
  if (paths.length === 0) return
  const { error } = await supabase.storage.from(BUCKET).remove(paths)
  if (error) logger.error('Failed to remove photos:', error.message)
}
