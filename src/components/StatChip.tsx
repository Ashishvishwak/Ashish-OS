interface StatChipProps {
  emoji: string
  label: string
  days: number
  /** 0–1, fill amount for the subtle bar underneath */
  fill?: number
}

/**
 * Small stat chip for the streak strip.
 * Shows emoji + label + day count with a subtle fill bar underneath.
 */
export default function StatChip({ emoji, label, days, fill = 0 }: StatChipProps) {
  const clampedFill = Math.min(1, Math.max(0, fill))

  return (
    <div className="relative flex flex-col items-center gap-1 px-4 py-3 bg-surface border border-border rounded-card min-w-[100px] overflow-hidden">
      {/* Subtle fill bar at the bottom */}
      <div
        className="absolute bottom-0 left-0 h-1 bg-accent/20 rounded-b-card transition-all duration-300"
        style={{ width: `${clampedFill * 100}%` }}
      />
      <div
        className="absolute bottom-0 left-0 h-1 bg-accent rounded-b-card transition-all duration-300"
        style={{ width: `${clampedFill * 100}%`, opacity: 0.6 }}
      />

      {/* Content */}
      <span className="text-lg leading-none">{emoji}</span>
      <span className="text-[11px] font-medium text-text-muted uppercase tracking-wide">
        {label}
      </span>
      <span className="text-lg font-semibold tabular-nums text-text leading-none">
        {days}
        <span className="text-[10px] font-normal text-text-muted ml-0.5">d</span>
      </span>
    </div>
  )
}
