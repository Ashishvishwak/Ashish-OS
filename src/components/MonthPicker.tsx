import { ChevronLeft, ChevronRight } from 'lucide-react'

interface MonthPickerProps {
  /** Selected month in 'YYYY-MM' format */
  value: string
  /** Called with the new 'YYYY-MM' string when user clicks an arrow */
  onChange: (month: string) => void
  /** Highlight the indicator when this equals the real current month */
  currentMonth?: string
}

function formatMonthDisplay(monthKey: string): string {
  const [year, month] = monthKey.split('-')
  const d = new Date(Number(year), Number(month) - 1, 1)
  return d.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })
}

function stepMonth(monthKey: string, direction: -1 | 1): string {
  const [year, month] = monthKey.split('-').map(Number)
  const d = new Date(year, month - 1 + direction, 1)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
}

export default function MonthPicker({ value, onChange, currentMonth }: MonthPickerProps) {
  const isCurrentMonth = value === currentMonth
  const label = formatMonthDisplay(value)

  return (
    <div className="flex items-center justify-between gap-4 px-4 py-3 bg-surface border border-border rounded-card">
      {/* Previous Month */}
      <button
        onClick={() => onChange(stepMonth(value, -1))}
        aria-label="Previous month"
        className="p-1.5 rounded-lg text-text-muted hover:text-accent hover:bg-bg border border-transparent hover:border-border transition-all duration-150"
      >
        <ChevronLeft size={16} />
      </button>

      {/* Month Label */}
      <div className="text-center flex-1">
        <span className="text-sm font-semibold text-text">{label}</span>
        {isCurrentMonth && (
          <span className="ml-2 inline-flex items-center px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide rounded-full bg-accent/10 border border-accent/25 text-accent">
            Current
          </span>
        )}
      </div>

      {/* Next Month */}
      <button
        onClick={() => onChange(stepMonth(value, 1))}
        aria-label="Next month"
        className="p-1.5 rounded-lg text-text-muted hover:text-accent hover:bg-bg border border-transparent hover:border-border transition-all duration-150"
      >
        <ChevronRight size={16} />
      </button>
    </div>
  )
}
