'use client'

import { useEffect, useState } from 'react'
import { loadMyCounts, type StoryCounts as Counts } from '@/lib/stories/countsApi'
import type { StorySummary } from '@/lib/stories/editorApi'
import styles from './StoryCounts.module.css'

const PERIODS = [
  { label: '7 days', days: 7 },
  { label: '30 days', days: 30 },
  { label: 'All time', days: null },
] as const

const COLUMNS: { key: keyof Counts; label: string }[] = [
  { key: 'views', label: 'Views' },
  { key: 'saves', label: 'Saves' },
  { key: 'mapTaps', label: 'Map taps' },
  { key: 'shares', label: 'Shares' },
]

const numbers = new Intl.NumberFormat()

interface Loaded {
  days: number | null
  /** Null when they couldn't be loaded */
  counts: Map<string, Counts> | null
}

/** How the author's published stories are doing */
export default function StoryCounts({ stories }: { stories: StorySummary[] }) {
  const [days, setDays] = useState<number | null>(7)
  const [loaded, setLoaded] = useState<Loaded | null>(null)
  const published = stories.filter(story => story.isPublished)
  const hasPublished = published.length > 0

  useEffect(() => {
    if (!hasPublished) return
    let isCurrent = true
    loadMyCounts(days)
      .catch(() => null)
      .then(counts => {
        if (isCurrent) setLoaded({ days, counts })
      })
    return () => {
      isCurrent = false
    }
  }, [days, hasPublished])

  if (!hasPublished) return null
  const current = loaded?.days === days ? loaded : null
  const hasFailed = current !== null && current.counts === null

  return (
    <section className={styles.counts} aria-labelledby="story-counts">
      <h2 id="story-counts">How they&apos;re doing</h2>
      <fieldset className={styles.periods}>
        <legend>Show</legend>
        {PERIODS.map(period => (
          <label key={period.label}>
            <input
              type="radio"
              name="counts-period"
              checked={days === period.days}
              onChange={() => setDays(period.days)}
            />
            {period.label}
          </label>
        ))}
      </fieldset>
      {hasFailed ? (
        <p role="alert">The numbers didn&apos;t load. Refresh to try again.</p>
      ) : (
        <table className={styles.table} aria-busy={!current}>
          <thead>
            <tr>
              <th scope="col">Story</th>
              {COLUMNS.map(column => <th key={column.key} scope="col">{column.label}</th>)}
            </tr>
          </thead>
          <tbody>
            {published.map(story => (
              <tr key={story.id}>
                <th scope="row">{story.title}</th>
                {COLUMNS.map(({ key, label }) => (
                  <td key={key} data-label={label}>
                    {current ? numbers.format(current.counts?.get(story.id)?.[key] ?? 0) : '–'}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <p className={styles.note}>
        Your own visits aren&apos;t counted while you&apos;re signed in. Some readers can&apos;t be counted, so
        treat these as a guide.
      </p>
    </section>
  )
}
