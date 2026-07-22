import type { ReactNode } from 'react'

interface CardProps {
  children: ReactNode
  className?: string
}

/**
 * Reusable card wrapper — 1px border, no shadow, 12px radius, 20px padding.
 * Matches the minimalist design system.
 */
export default function Card({ children, className = '' }: CardProps) {
  return (
    <div
      className={`
        bg-surface border border-border rounded-card p-5
        transition-colors duration-150
        ${className}
      `}
    >
      {children}
    </div>
  )
}
