export default function AuthMessage({ tone, children }: { tone: 'success' | 'destructive'; children: React.ReactNode }) {
  return (
    <div
      role={tone === 'success' ? 'status' : 'alert'}
      style={{
        padding: '0.75rem',
        background: `var(--${tone}-subtle)`,
        border: `2px solid var(--${tone})`,
        borderRadius: 'var(--radius)',
        color: `var(--${tone})`,
        fontSize: '0.875rem',
        marginBottom: '1rem',
      }}
    >
      {children}
    </div>
  )
}
