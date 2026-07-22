interface ProgressBarProps {
  /** 0–100 */
  value: number
  /** Optional label shown to the right */
  label?: string
  className?: string
}

/**
 * Flat progress bar — 6px height, accent fill, no gradient.
 */
export default function ProgressBar({ value, label, className = '' }: ProgressBarProps) {
  const clamped = Math.min(100, Math.max(0, value))

  return (
    <div className={`flex items-center gap-3 ${className}`}>
      <div className="flex-1 h-1.5 bg-border rounded-full overflow-hidden">
        <div
          className="h-full bg-accent rounded-full transition-all duration-300 ease-out"
          style={{ width: `${clamped}%` }}
        />
      </div>
      {label !== undefined && (
        <span className="text-xs font-medium tabular-nums text-text-muted shrink-0">
          {label}
        </span>
      )}
    </div>
  )
}
