'use client'

import type { ReactNode } from 'react'
import { countAction } from '@/lib/analytics'

interface MapsLinkProps {
  href: string
  className?: string
  children: ReactNode
}

export default function MapsLink({ href, className, children }: MapsLinkProps) {
  return (
    <a
      className={className}
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      onClick={() => countAction('Google Maps opened')}
    >
      {children}
    </a>
  )
}
