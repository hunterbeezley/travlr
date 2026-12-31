import { logger } from '@/lib/logger'
import { supabase } from '@/lib/supabase'

export interface StoryCounts {
  views: number
  saves: number
  mapTaps: number
  shares: number
}

interface CountsRow {
  story_id: string
  views: number
  saves: number
  map_taps: number
  shares: number
}

/** Totals for the signed-in author's stories, by story ID. Null days means all time. */
export async function loadMyCounts(days: number | null): Promise<Map<string, StoryCounts>> {
  const { data, error } = await supabase.rpc('get_my_story_counts', { p_days: days })
  if (error) {
    logger.error('Failed to load story counts:', error.message)
    throw new Error('Failed to load story counts')
  }
  const rows: CountsRow[] = data ?? []
  return new Map(
    rows.map(row => [
      row.story_id,
      { views: row.views, saves: row.saves, mapTaps: row.map_taps, shares: row.shares },
    ])
  )
}
