import styles from './RouteLine.module.css'

interface RouteLineProps {
  count: number
  /** Follows the count, as in "4 stops in Portland" */
  label?: string
  size?: 'small' | 'large'
}

const MAX_SHOWN = 6

/**
 * Travlr's signature: a story's places as numbered stops on a dashed route.
 * Used on story covers, city tiles and the editor, and drawn into share pictures.
 */
export default function RouteLine({ count, label, size = 'large' }: RouteLineProps) {
  const shown = Math.min(count, MAX_SHOWN)
  const text = `${count} ${count === 1 ? 'stop' : 'stops'}${label ? ` ${label}` : ''}`

  return (
    <p className={styles.route} data-size={size}>
      <span className={styles.stops} aria-hidden="true">
        {Array.from({ length: shown }, (_, index) => (
          <span key={index} className={styles.stop}>
            {size === 'large' ? index + 1 : null}
          </span>
        ))}
        {count > MAX_SHOWN && <span className={styles.more}>+{count - MAX_SHOWN}</span>}
      </span>
      <span>{text}</span>
    </p>
  )
}
