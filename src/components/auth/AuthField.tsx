import type { InputHTMLAttributes } from 'react'

interface AuthFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  id: string
  label: string
}

export default function AuthField({ id, label, ...input }: AuthFieldProps) {
  return (
    <div className="form-group">
      <label
        htmlFor={id}
        style={{
          display: 'block',
          fontSize: '0.75rem',
          fontWeight: '600',
          marginBottom: '0.5rem',
          fontFamily: 'var(--font-body)',
          color: 'var(--muted-foreground)',
        }}
      >
        {label}
      </label>
      <input id={id} className="form-input" required {...input} />
    </div>
  )
}
