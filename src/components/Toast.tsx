'use client'
import { useEffect } from 'react'
import { Check, X, AlertCircle, Info } from 'lucide-react'

interface ToastProps {
  message: string
  icon?: string
  duration?: number
  onClose: () => void
  variant?: 'success' | 'error' | 'warning' | 'info' | 'default'
}

export default function Toast({
  message,
  icon,
  duration = 3000,
  onClose,
  variant = 'default'
}: ToastProps) {
  useEffect(() => {
    const timer = setTimeout(() => {
      onClose()
    }, duration)

    return () => clearTimeout(timer)
  }, [duration, onClose])

  // Variant configurations
  const variantConfig = {
    success: {
      background: 'var(--success-subtle)',
      borderColor: 'var(--success)',
      icon: <Check size={20} strokeWidth={2.5} style={{ color: 'var(--success)' }} />,
      iconBg: 'var(--success-subtle)'
    },
    error: {
      background: 'var(--destructive-subtle)',
      borderColor: 'var(--destructive)',
      icon: <X size={20} strokeWidth={2.5} style={{ color: 'var(--destructive)' }} />,
      iconBg: 'var(--destructive-subtle)'
    },
    warning: {
      background: 'var(--muted)',
      borderColor: 'var(--warning)',
      icon: <AlertCircle size={20} strokeWidth={2.5} style={{ color: 'var(--warning)' }} />,
      iconBg: 'transparent'
    },
    info: {
      background: 'var(--accent-subtle)',
      borderColor: 'var(--accent)',
      icon: <Info size={20} strokeWidth={2.5} style={{ color: 'var(--accent)' }} />,
      iconBg: 'var(--accent-subtle)'
    },
    default: {
      background: 'var(--accent)',
      borderColor: 'var(--accent)',
      icon: icon ? <span style={{ fontSize: '1.25rem' }}>{icon}</span> : null,
      iconBg: 'transparent'
    }
  }

  const config = variantConfig[variant]

  return (
    <div
      role="alert"
      aria-live="polite"
      className="glass-strong"
      style={{
        position: 'fixed',
        bottom: '2rem',
        left: '50%',
        transform: 'translateX(-50%)',
        background: config.background,
        border: `1px solid ${config.borderColor}`,
        color: 'var(--foreground)',
        padding: '1rem 1.5rem',
        borderRadius: 'var(--radius-lg)',
        boxShadow: 'var(--shadow-xl)',
        zIndex: 9999,
        animation: 'toastSlideUp 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
        fontFamily: 'var(--font-body)',
        fontSize: '0.875rem',
        fontWeight: '600',
        display: 'flex',
        alignItems: 'center',
        gap: '0.75rem',
        minWidth: '250px',
        maxWidth: '90vw'
      }}
    >
      {/* Icon container with animation for success variant */}
      {config.icon && (
        <div
          className={variant === 'success' ? 'animate-scale-in' : ''}
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: 32,
            height: 32,
            borderRadius: '50%',
            background: config.iconBg,
            flexShrink: 0
          }}
        >
          {config.icon}
        </div>
      )}
      <span>{message}</span>

      <style jsx>{`
        @keyframes toastSlideUp {
          from {
            opacity: 0;
            transform: translate(-50%, 20px);
          }
          to {
            opacity: 1;
            transform: translate(-50%, 0);
          }
        }
      `}</style>
    </div>
  )
}
