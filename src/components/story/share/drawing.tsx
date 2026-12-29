import 'server-only'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import type { ImageResponse } from 'next/og'
import sharp from 'sharp'
import { logger } from '@/lib/logger'

// Always the light theme: a picture can't know how it will be shown
export const INK = '#111213'
export const SOFT = '#5c6064'
export const LINE = '#dfe1e3'
/** The signature stop color, as in theme.css */
export const STOP = '#d4431c'

/** The wordmark with its stop, as drawn in the nav */
export function Wordmark({ size }: { size: number }) {
  const dot = Math.round(size * 0.26)
  return (
    <div style={{ display: 'flex', alignItems: 'baseline', fontFamily: 'Newsreader', fontSize: size, letterSpacing: '-0.02em' }}>
      Travlr
      <div style={{ width: dot, height: dot, marginLeft: Math.round(dot * 0.4), borderRadius: dot, background: STOP }} />
    </div>
  )
}

const PHOTO_TIMEOUT_MS = 6000

const loadFont = (file: string) => readFile(join(process.cwd(), 'src/assets/fonts', file))

export async function loadFonts() {
  const [serif, sans] = await Promise.all([
    loadFont('newsreader-latin-500-normal.woff'),
    loadFont('instrument-sans-latin-500-normal.woff'),
  ])
  return [
    { name: 'Instrument Sans', data: sans, weight: 500 as const },
    { name: 'Newsreader', data: serif, weight: 500 as const },
  ]
}

/** Cropped to its slot. A picture without its photo is better than none. */
export async function loadPhoto(url: string, width: number, height: number): Promise<string | null> {
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(PHOTO_TIMEOUT_MS) })
    if (!response.ok) throw new Error(`Photo returned ${response.status}`)
    const photo = await sharp(await response.arrayBuffer())
      .rotate()
      .resize(width, height, { fit: 'cover' })
      .jpeg({ quality: 88 })
      .toBuffer()
    return `data:image/jpeg;base64,${photo.toString('base64')}`
  } catch (error) {
    logger.error('Share picture photo failed:', error)
    return null
  }
}

// Drawing emoji means downloading each one from another site, and the whole
// picture fails when that does
const EMOJI = /[\p{Extended_Pictographic}\p{Regional_Indicator}\p{Emoji_Modifier}\u200D\uFE0F\u20E3]/gu
export const withoutEmoji = (text: string) => text.replace(EMOJI, '').replace(/\s+/g, ' ').trim()

/** Messaging apps skip large previews, and a PNG of a photo is large */
export async function toJpeg(image: ImageResponse, quality: number, cacheControl: string) {
  const jpeg = await sharp(await image.arrayBuffer()).jpeg({ quality }).toBuffer()
  return new Response(new Uint8Array(jpeg), {
    headers: { 'Content-Type': 'image/jpeg', 'Cache-Control': cacheControl },
  })
}

export const countOf = (count: number, one: string, many: string) =>
  `${count} ${count === 1 ? one : many}`
