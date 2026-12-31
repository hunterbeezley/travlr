'use client'

import { supabase } from './supabase'
import { logger } from './logger'

const BUCKET = 'travlr-images'
const MAX_BYTES = 5 * 1024 * 1024
const TYPES = ['image/jpeg', 'image/png', 'image/webp']
const SIZE = 400

/** What's wrong with a picked file, in words a person can act on */
export function getPhotoProblem(file: File): string | null {
  if (!TYPES.includes(file.type)) return 'Use a JPEG, PNG or WebP photo.'
  if (file.size > MAX_BYTES) return 'That photo is over 5 MB. Try a smaller one.'
  return null
}

/** Square-crops from the centre and scales down; avatars never show larger */
function toSquare(file: File): Promise<Blob> {
  return new Promise(resolve => {
    const image = new Image()
    const source = URL.createObjectURL(file)
    image.onload = () => {
      const side = Math.min(image.width, image.height)
      const scale = Math.min(SIZE / side, 1)
      const canvas = document.createElement('canvas')
      canvas.width = canvas.height = Math.round(side * scale)
      canvas
        .getContext('2d')
        ?.drawImage(image, (image.width - side) / 2, (image.height - side) / 2, side, side, 0, 0, canvas.width, canvas.height)
      URL.revokeObjectURL(source)
      canvas.toBlob(blob => resolve(blob ?? file), file.type, 0.85)
    }
    image.onerror = () => {
      URL.revokeObjectURL(source)
      resolve(file)
    }
    image.src = source
  })
}

/** Uploads a profile photo and returns its public address */
export async function uploadProfilePhoto(file: File, userId: string): Promise<string> {
  const extension = file.type.split('/')[1]
  const path = `${userId}/profiles/${Date.now()}.${extension}`
  const { error } = await supabase.storage
    .from(BUCKET)
    .upload(path, await toSquare(file), { cacheControl: '3600', upsert: false, contentType: file.type })
  if (error) {
    logger.error('Failed to upload profile photo:', error.message)
    throw new Error('Upload failed')
  }
  return supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl
}
