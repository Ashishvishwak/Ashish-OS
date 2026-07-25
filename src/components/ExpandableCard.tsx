import type { ReactNode } from 'react'
import { ChevronDown, ChevronUp } from 'lucide-react'
import Card from './Card'

interface ExpandableCardProps {
  /** The always-visible header content (left side) */
  header: ReactNode
  /** The always-visible right-side controls (progress, actions, etc.) */
  controls?: ReactNode
  /** Content shown below the header (e.g. progress bar) that is always visible */
  preview?: ReactNode
  /** Expanded body content */
  children: ReactNode
  /** Whether this card is expanded */
  isExpanded: boolean
  /** Callback to toggle */
  onToggle: () => void
  /** Extra className forwarded to Card */
  className?: string
}

/**
 * Shared expand/collapse card used across Learning, Projects, Reading, and Weekly Review.
 * Eliminates the duplicated chevron + isExpanded pattern that was in each section.
 */
export default function ExpandableCard({
  header,
  controls,
  preview,
  children,
  isExpanded,
  onToggle,
  className = '',
}: ExpandableCardProps) {
  return (
    <Card className={`space-y-4 ${className}`}>
      {/* Header row */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        {/* Toggle + header content */}
        <div className="flex items-center gap-3 flex-1 min-w-0">
          <button
            onClick={onToggle}
            className="p-1.5 rounded-lg bg-bg border border-border hover:border-accent text-text-muted hover:text-accent transition-colors shrink-0"
            aria-expanded={isExpanded}
          >
            {isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
          </button>
          <div className="flex-1 min-w-0">{header}</div>
        </div>

        {/* Right-side controls */}
        {controls && (
          <div className="flex items-center gap-3 shrink-0 flex-wrap">
            {controls}
          </div>
        )}
      </div>

      {/* Always-visible preview area (e.g. progress bar) */}
      {preview}

      {/* Expanded body */}
      {isExpanded && (
        <div className="pt-3 border-t border-border">
          {children}
        </div>
      )}
    </Card>
  )
}
