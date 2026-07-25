import { useState } from 'react'
import {
  BookMarked,
  Timer,
  DollarSign,
  XCircle,
  CheckCircle,
  Trophy,
  AlertTriangle,
  Save,
  ChevronDown,
  ChevronUp,
  CalendarDays,
} from 'lucide-react'
import { useStorage } from '../storage/useStorage'
import Card from '../components/Card'
import type { WeeklyReviewEntry } from '../types'

// ── Helpers ──

function getISOWeekKey(date = new Date()): string {
  const d = new Date(date)
  d.setHours(0, 0, 0, 0)
  // Thursday in current week determines the year
  d.setDate(d.getDate() + 3 - ((d.getDay() + 6) % 7))
  const week1 = new Date(d.getFullYear(), 0, 4)
  const weekNum =
    1 +
    Math.round(
      ((d.getTime() - week1.getTime()) / 86400000 - 3 + ((week1.getDay() + 6) % 7)) / 7
    )
  return `${d.getFullYear()}-W${String(weekNum).padStart(2, '0')}`
}

function formatWeekLabel(weekKey: string): string {
  // Parse "2026-W30" → find Monday of that week
  const [yearStr, weekStr] = weekKey.split('-W')
  const year = Number(yearStr)
  const week = Number(weekStr)

  // Jan 4 is always in week 1
  const jan4 = new Date(year, 0, 4)
  const monday = new Date(jan4)
  monday.setDate(jan4.getDate() - ((jan4.getDay() + 6) % 7) + (week - 1) * 7)
  const sunday = new Date(monday)
  sunday.setDate(monday.getDate() + 6)

  const fmt = (d: Date) =>
    d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })

  return `${fmt(monday)} – ${fmt(sunday)}, ${year}`
}

function generateId(): string {
  return 'wr-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6)
}

// ── Questions config ──

interface Question {
  field: keyof Omit<WeeklyReviewEntry, 'id' | 'weekKey' | 'createdAt'>
  label: string
  placeholder: string
  icon: React.ReactNode
}

const QUESTIONS: Question[] = [
  {
    field: 'learned',
    label: 'What did I learn this week?',
    placeholder: 'New concepts, skills, frameworks, insights...',
    icon: <BookMarked size={15} className="text-accent" />,
  },
  {
    field: 'earnedMoney',
    label: 'What earned or built money/value?',
    placeholder: 'Freelance income, shipped features, productive work...',
    icon: <DollarSign size={15} className="text-green-500" />,
  },
  {
    field: 'biggestWin',
    label: 'Biggest win of the week?',
    placeholder: 'The single most impactful thing I shipped or achieved...',
    icon: <Trophy size={15} className="text-yellow-500" />,
  },
  {
    field: 'biggestMistake',
    label: 'Biggest mistake or failure?',
    placeholder: 'What went wrong and why...',
    icon: <AlertTriangle size={15} className="text-red-400" />,
  },
  {
    field: 'wastedTime',
    label: 'What wasted my time?',
    placeholder: 'Distractions, low-value activities, rabbit holes...',
    icon: <Timer size={15} className="text-text-muted" />,
  },
  {
    field: 'shouldStop',
    label: 'What should I stop doing?',
    placeholder: 'Habits, behaviours, patterns that hurt me...',
    icon: <XCircle size={15} className="text-red-400" />,
  },
  {
    field: 'shouldContinue',
    label: 'What should I continue doing?',
    placeholder: 'Working habits, mindsets, routines that are helping...',
    icon: <CheckCircle size={15} className="text-accent" />,
  },
]

type DraftEntry = Omit<WeeklyReviewEntry, 'id' | 'weekKey' | 'createdAt'>

const EMPTY_DRAFT: DraftEntry = {
  learned: '',
  wastedTime: '',
  earnedMoney: '',
  shouldStop: '',
  shouldContinue: '',
  biggestWin: '',
  biggestMistake: '',
}

// ── Default seed data ──

const DEFAULT_REVIEWS: WeeklyReviewEntry[] = [
  {
    id: 'wr-seed-1',
    weekKey: '2026-W28',
    learned: 'Deeply understood Chrome MV3 storage API and cross-tab synchronisation patterns. Learned how useStorage hook can be made robust with fallbacks.',
    earnedMoney: 'Shipped Steps 1-3 of Ashish OS on schedule. Client freelance backend work approved.',
    biggestWin: 'Got the Sidebar + Section switching working in one session with zero TypeScript errors at build time.',
    biggestMistake: 'Didn\'t push code to GitHub for 3 days — lost track of git hygiene.',
    wastedTime: 'Too many YouTube breaks. Context-switching between projects mid-deep-work blocks.',
    shouldStop: 'Checking phone during focused coding sessions. Skipping gym on "busy" days.',
    shouldContinue: 'Daily build-in-public commits. Using console.log-based verification before moving to next step.',
    createdAt: '2026-07-13T20:00:00Z',
  },
  {
    id: 'wr-seed-2',
    weekKey: '2026-W29',
    learned: 'Mastered Tailwind custom config tokens (CSS variables + arbitrary values). Understood React state lifting and prop drilling avoidance patterns.',
    earnedMoney: 'Completed Dashboard (Step 4) and Goals hierarchy (Step 5). Added real streak data to Habits tracker.',
    biggestWin: 'Dashboard fully connected to live Goals and Habits data — everything reactive through chrome.storage.',
    biggestMistake: 'Underestimated how long the 30-day habit grid CSS would take. Should have planned the layout first.',
    wastedTime: 'Debugging a TypeScript error that was simply an unused import for 30+ minutes.',
    shouldStop: 'Rushing to code before thinking through the component interface design.',
    shouldContinue: 'Committing after every confirmed step. Weekly review habit — this is paying off.',
    createdAt: '2026-07-20T20:00:00Z',
  },
]

export default function WeeklyReview() {
  const [reviews, setReviews] = useStorage<WeeklyReviewEntry[]>('weeklyReviews', DEFAULT_REVIEWS)
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)

  const currentWeekKey = getISOWeekKey()
  const existingCurrentEntry = reviews.find((r) => r.weekKey === currentWeekKey)

  const [draft, setDraft] = useState<DraftEntry>(
    existingCurrentEntry
      ? {
          learned: existingCurrentEntry.learned,
          wastedTime: existingCurrentEntry.wastedTime,
          earnedMoney: existingCurrentEntry.earnedMoney,
          shouldStop: existingCurrentEntry.shouldStop,
          shouldContinue: existingCurrentEntry.shouldContinue,
          biggestWin: existingCurrentEntry.biggestWin,
          biggestMistake: existingCurrentEntry.biggestMistake,
        }
      : { ...EMPTY_DRAFT }
  )

  function handleDraftChange(
    field: keyof DraftEntry,
    value: string
  ) {
    setDraft((prev) => ({ ...prev, [field]: value }))
    setSaved(false)
  }

  function handleSave() {
    const entry: WeeklyReviewEntry = {
      id: existingCurrentEntry?.id || generateId(),
      weekKey: currentWeekKey,
      createdAt: existingCurrentEntry?.createdAt || new Date().toISOString(),
      ...draft,
    }

    setReviews((prev) => {
      const filtered = prev.filter((r) => r.weekKey !== currentWeekKey)
      return [entry, ...filtered]
    })

    setSaved(true)
    setTimeout(() => setSaved(false), 2500)
  }

  // Past entries — all except current week, most recent first
  const pastEntries = reviews
    .filter((r) => r.weekKey !== currentWeekKey)
    .sort((a, b) => b.weekKey.localeCompare(a.weekKey))

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-semibold text-text">Weekly Review</h2>
        <p className="text-sm text-text-muted mt-1">
          Structured reflection to extract lessons, calibrate direction, and build intentionality.
        </p>
      </div>

      {/* Current Week Form */}
      <Card className="space-y-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <CalendarDays size={18} className="text-accent" />
            <div>
              <h3 className="text-sm font-semibold text-text">
                This Week ({currentWeekKey})
              </h3>
              <p className="text-xs text-text-muted">{formatWeekLabel(currentWeekKey)}</p>
            </div>
          </div>
          {existingCurrentEntry && (
            <span className="text-[11px] font-semibold text-accent px-2.5 py-0.5 rounded-full bg-accent/10 border border-accent/20">
              Draft saved
            </span>
          )}
        </div>

        {/* Question Fields */}
        <div className="space-y-4">
          {QUESTIONS.map(({ field, label, placeholder, icon }) => (
            <div key={field}>
              <label className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-text-muted mb-1.5">
                {icon}
                {label}
              </label>
              <textarea
                rows={3}
                value={draft[field]}
                onChange={(e) => handleDraftChange(field, e.target.value)}
                placeholder={placeholder}
                className="w-full px-3 py-2.5 text-sm bg-bg border border-border rounded-lg text-text placeholder:text-text-muted/40 focus:outline-none focus:border-accent transition-colors resize-none"
              />
            </div>
          ))}
        </div>

        {/* Save Button */}
        <div className="flex justify-end items-center gap-3 pt-2 border-t border-border">
          {saved && (
            <span className="text-xs font-medium text-accent flex items-center gap-1.5">
              <CheckCircle size={14} />
              Saved for {currentWeekKey}
            </span>
          )}
          <button
            onClick={handleSave}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium bg-accent text-white rounded-lg hover:opacity-90 transition-opacity"
          >
            <Save size={15} />
            <span>{existingCurrentEntry ? 'Update Review' : 'Save Review'}</span>
          </button>
        </div>
      </Card>

      {/* Past Entries */}
      {pastEntries.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-xs font-medium uppercase tracking-wide text-text-muted px-1">
            Past Reviews ({pastEntries.length})
          </h3>

          {pastEntries.map((entry) => {
            const isExpanded = expandedId === entry.id

            return (
              <Card key={entry.id} className="space-y-0 overflow-hidden">
                {/* Collapsed Row */}
                <button
                  onClick={() => setExpandedId((prev) => (prev === entry.id ? null : entry.id))}
                  className="w-full flex items-center justify-between gap-4 text-left group"
                >
                  <div className="flex items-center gap-3">
                    <span className="p-1.5 rounded-lg bg-bg border border-border group-hover:border-accent text-text-muted group-hover:text-accent transition-colors">
                      {isExpanded ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
                    </span>
                    <div>
                      <span className="text-sm font-semibold text-text">
                        {entry.weekKey}
                      </span>
                      <p className="text-xs text-text-muted mt-0.5">
                        {formatWeekLabel(entry.weekKey)}
                      </p>
                    </div>
                  </div>

                  {/* Preview of biggest win */}
                  {entry.biggestWin && !isExpanded && (
                    <p className="text-xs text-text-muted truncate max-w-[240px] italic hidden sm:block">
                      🏆 {entry.biggestWin.split('\n')[0]}
                    </p>
                  )}
                </button>

                {/* Expanded Answers */}
                {isExpanded && (
                  <div className="mt-4 pt-4 border-t border-border space-y-4">
                    {QUESTIONS.map(({ field, label, icon }) => {
                      const value = entry[field]
                      if (!value) return null
                      return (
                        <div key={field}>
                          <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-text-muted mb-1">
                            {icon}
                            {label}
                          </p>
                          <p className="text-sm text-text leading-relaxed whitespace-pre-wrap bg-bg rounded-lg px-3 py-2.5 border border-border">
                            {value}
                          </p>
                        </div>
                      )
                    })}
                  </div>
                )}
              </Card>
            )
          })}
        </div>
      )}

      {/* Empty past state */}
      {pastEntries.length === 0 && (
        <Card className="text-center py-8 border-dashed">
          <p className="text-sm text-text-muted italic">
            No past reviews yet. Save this week's review and it will appear here next week.
          </p>
        </Card>
      )}
    </div>
  )
}
