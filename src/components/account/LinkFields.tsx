import type { LinkField } from '@/lib/profileLinks'
import styles from './Account.module.css'

const FIELDS: { field: LinkField; label: string; placeholder: string }[] = [
  { field: 'instagram', label: 'Instagram', placeholder: '@yourname' },
  { field: 'tiktok', label: 'TikTok', placeholder: '@yourname' },
  { field: 'youtube', label: 'YouTube', placeholder: '@yourname' },
  { field: 'website', label: 'Website', placeholder: 'example.com' },
]

interface LinkFieldsProps {
  values: Record<LinkField, string>
  onChange: (field: LinkField, value: string) => void
}

export default function LinkFields({ values, onChange }: LinkFieldsProps) {
  return (
    <fieldset className={styles.linkFields}>
      <legend>Your links <small>optional</small></legend>
      {FIELDS.map(({ field, label, placeholder }) => (
        <label key={field} className={styles.field}>
          <span>{label}</span>
          <input
            value={values[field]}
            maxLength={300}
            placeholder={placeholder}
            inputMode={field === 'website' ? 'url' : undefined}
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            onChange={event => onChange(field, event.target.value)}
          />
        </label>
      ))}
    </fieldset>
  )
}
