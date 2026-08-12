import { useEffect, useState } from 'react'
import { Activity, Clock, Globe, BarChart2, TrendingUp } from 'lucide-react'
import Card from '../components/Card'
import { seedDemoActivity } from '../utils/activitySeed'
import type { DailyActivity, ActivityEntry, ActivityCategory, CategoryRule } from '../types'

// ─── Design tokens ───────────────────────────────────────────────────────────

/**
 * Blue palette supplied by user:
 *   #90CAF9 — light blue  → Timepass (leisure)
 *   #2196F3 — medium blue → Learning
 *   #0D47A1 — dark blue   → Focus (deep work)
 *   Uncategorized uses the existing border/muted tone.
 */
const CATEGORY_CONFIG: Record<
  ActivityCategory,
  { color: string; textClass: string; label: string }
> = {
  Work:          { color: '#1565C0', textClass: 'text-[#1565C0]',  label: 'Work' },
  Focus:         { color: '#0D47A1', textClass: 'text-[#0D47A1]',  label: 'Focus' },
  Learning:      { color: '#2196F3', textClass: 'text-[#2196F3]',  label: 'Learning' },
  Timepass:      { color: '#90CAF9', textClass: 'text-[#5b9bd5]',  label: 'Timepass' },
  Uncategorized: { color: '#9E9E9E', textClass: 'text-text-muted', label: 'Other' },
}

const CATEGORY_ORDER: ActivityCategory[] = ['Work', 'Focus', 'Learning', 'Timepass', 'Uncategorized']

// ─── Category helpers ────────────────────────────────────────────────────────

/** Match a domain against a pattern (exact or *.base suffix wildcard). */
function matchesPattern(domain: string, pattern: string): boolean {
  const p = pattern.trim().toLowerCase()
  const d = domain.toLowerCase()
  if (p.startsWith('*.')) {
    const base = p.slice(2)
    return d === base || d.endsWith('.' + base)
  }
  return d === p
}

/**
 * Resolve a domain's category from the live CategoryRules list.
 * First match wins; falls back to 'Uncategorized'.
 * Called at render time so rule changes take effect immediately.
 */
function resolveCategory(domain: string, rules: CategoryRule[]): ActivityCategory {
  for (const rule of rules) {
    if (matchesPattern(domain, rule.pattern)) return rule.category
  }
  return 'Uncategorized'
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

function todayKey(): string {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

/** Return the last N day-keys (today last). */
function lastNDayKeys(n: number): string[] {
  const keys: string[] = []
  const now = new Date()
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(now)
    d.setDate(d.getDate() - i)
    keys.push(
      `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
    )
  }
  return keys
}

/** Format a YYYY-MM-DD key into a short label like "Mon 28" */
function formatDayLabel(key: string): string {
  const [y, m, d] = key.split('-').map(Number)
  const date = new Date(y, m - 1, d)
  const day = date.toLocaleDateString('en-US', { weekday: 'short' })
  return `${day} ${d}`
}

function formatMinutes(mins: number): string {
  if (mins < 60) return `${mins}m`
  const h = Math.floor(mins / 60)
  const m = mins % 60
  return m === 0 ? `${h}h` : `${h}h ${m}m`
}

/**
 * Sum minutes per category across an entry array.
 * Requires the live rules list so category is always computed fresh.
 */
function sumByCategory(
  entries: ActivityEntry[],
  rules: CategoryRule[],
): Record<ActivityCategory, number> {
  const totals: Record<ActivityCategory, number> = {
    Work: 0, Focus: 0, Learning: 0, Timepass: 0, Uncategorized: 0,
  }
  for (const e of entries) {
    const cat = resolveCategory(e.domain, rules)
    totals[cat] = (totals[cat] ?? 0) + e.minutes
  }
  return totals
}

// ─── Sub-components ───────────────────────────────────────────────────────────

interface StackedBarProps {
  totals: Record<ActivityCategory, number>
  totalMins: number
  /** If true, show minute labels inside segments; if false, mini bar only */
  showLabels?: boolean
}

function StackedBar({ totals, totalMins, showLabels = false }: StackedBarProps) {
  if (totalMins === 0) {
    return (
      <div className="h-6 rounded-full bg-border/40 w-full" title="No data" />
    )
  }

  // Pre-compute segments so we know which is first/last for border-radius
  const segments = CATEGORY_ORDER
    .filter((cat) => totals[cat] > 0)
    .map((cat) => ({
      cat,
      mins: totals[cat],
      pct: (totals[cat] / totalMins) * 100,
      cfg: CATEGORY_CONFIG[cat],
    }))

  return (
    // overflow-hidden on the container clips children cleanly to the pill shape.
    // NO gap — gaps cause widths to exceed 100% and clip the last segment.
    <div className="flex h-6 w-full rounded-full overflow-hidden">
      {segments.map(({ cat, mins, pct, cfg }) => (
        <div
          key={cat}
          style={{ width: `${pct}%`, backgroundColor: cfg.color }}
          className="flex items-center justify-center transition-all duration-300 shrink-0"
          title={`${cfg.label}: ${formatMinutes(mins)} (${Math.round(pct)}%)`}
        >
          {showLabels && pct > 12 && (
            <span className="text-[10px] font-semibold text-white/90 px-1 truncate select-none leading-none">
              {Math.round(pct)}%
            </span>
          )}
        </div>
      ))}
    </div>
  )
}


// ─── Main Component ───────────────────────────────────────────────────────────

export default function ActivitySection() {
  // Raw storage reads — we read directly from chrome.storage.local since
  // useStorage is designed for single-key reads and we need 7 keys at once.
  const [weekData, setWeekData] = useState<Record<string, DailyActivity>>({})
  const [rules, setRules] = useState<CategoryRule[]>([])
  const [isLoading, setIsLoading] = useState(true)

  const dayKeys = lastNDayKeys(7)
  const storageKeys = dayKeys.map((k) => `activity-${k}`)
  const today = todayKey()
  const todayStorageKey = `activity-${today}`

  useEffect(() => {
    function load() {
      const isChromeAvailable =
        typeof chrome !== 'undefined' &&
        typeof chrome.storage !== 'undefined' &&
        typeof chrome.storage.local?.get === 'function'

      if (!isChromeAvailable) {
        setIsLoading(false)
        return
      }

      // Load activity data AND categoryRules in one go so category is always
      // resolved from the current rules, not from stale stored values.
      const keysToFetch = [...storageKeys, 'categoryRules']
      chrome.storage.local.get(keysToFetch, (result) => {
        const parsed: Record<string, DailyActivity> = {}
        for (const key of storageKeys) {
          const dateKey = key.replace('activity-', '')
          if (result[key]) {
            parsed[dateKey] = result[key] as DailyActivity
          }
        }
        setWeekData(parsed)
        setRules((result['categoryRules'] as CategoryRule[]) ?? [])
        setIsLoading(false)
      })
    }

    // Seed demo data for any day that has no real tracking yet, then load
    seedDemoActivity().then(load).catch(load)

    // Refresh every second so the view reflects storage changes immediately.
    // The background alarm that WRITES new data still fires once per minute
    // (Chrome's hard minimum), so display precision is still minute-granular.
    const interval = setInterval(load, 1_000)
    return () => clearInterval(interval)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [todayStorageKey])

  // ── Today's data ──────────────────────────────────────────────────────────
  const todayActivity = weekData[today]
  const todayEntries: ActivityEntry[] = todayActivity?.entries ?? []
  // Category computed dynamically from live rules — never from stored values
  const todayTotals = sumByCategory(todayEntries, rules)
  const todayTotal = todayEntries.reduce((s, e) => s + e.minutes, 0)

  // Top domains sorted by minutes desc
  const topDomains = [...todayEntries]
    .sort((a, b) => b.minutes - a.minutes)

  // ── 7-day data ────────────────────────────────────────────────────────────
  const weekMaxMins = dayKeys.reduce((max, dk) => {
    const entries = weekData[dk]?.entries ?? []
    const total = entries.reduce((s, e) => s + e.minutes, 0)
    return Math.max(max, total)
  }, 1) // guard against div-by-zero

  return (
    <div className="space-y-6">
      {/* ── Header ── */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-semibold text-text">Activity Tracker</h2>
          <p className="text-sm text-text-muted mt-1">
            How you spent your browser time — tracked automatically in the background.
          </p>
        </div>
        <div className="flex items-center gap-1.5 text-xs text-text-muted">
          <Activity size={14} className="text-accent" />
          <span>Live · tracked per minute, refreshed live</span>
        </div>
      </div>

      {/* ── Legend ── */}
      <div className="flex flex-wrap gap-3">
        {CATEGORY_ORDER.map((cat) => {
          const cfg = CATEGORY_CONFIG[cat]
          return (
            <span key={cat} className="flex items-center gap-1.5 text-xs text-text-muted">
              <span
                className="w-3 h-3 rounded-sm"
                style={{ backgroundColor: cfg.color }}
              />
              {cfg.label}
            </span>
          )
        })}
      </div>

      {/* ── Today's Breakdown ── */}
      <Card>
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Clock size={16} className="text-accent" />
            <h3 className="text-xs font-medium uppercase tracking-wide text-text-muted">
              Today's Breakdown
            </h3>
          </div>
          <span className="text-xs font-semibold tabular-nums text-text">
            {formatMinutes(todayTotal)} total
          </span>
        </div>

        {isLoading ? (
          <div className="h-6 rounded-full bg-border/40 animate-pulse" />
        ) : (
          <StackedBar totals={todayTotals} totalMins={todayTotal} showLabels />
        )}

        {/* Category stats row */}
        {!isLoading && todayTotal > 0 && (
          <div className="mt-4 grid grid-cols-2 sm:grid-cols-5 gap-3">
            {CATEGORY_ORDER.map((cat) => {
              const mins = todayTotals[cat]
              if (mins === 0) return null
              const pct = Math.round((mins / todayTotal) * 100)
              const cfg = CATEGORY_CONFIG[cat]
              return (
                <div key={cat} className="flex flex-col gap-1 px-3 py-2.5 bg-bg rounded-lg border border-border">
                  <span
                    className="text-[11px] font-semibold uppercase tracking-wide"
                    style={{ color: cfg.color }}
                  >
                    {cfg.label}
                  </span>
                  <span className="text-base font-bold tabular-nums text-text">
                    {formatMinutes(mins)}
                  </span>
                  <span className="text-[11px] text-text-muted">{pct}% of today</span>
                </div>
              )
            })}
          </div>
        )}

        {!isLoading && todayTotal === 0 && (
          <p className="text-sm text-text-muted text-center py-6 italic">
            No activity recorded yet today. Browse a while and come back!
          </p>
        )}
      </Card>

      {/* ── Top Domains Today ── */}
      <Card>
        <div className="flex items-center gap-2 mb-4">
          <Globe size={16} className="text-accent" />
          <h3 className="text-xs font-medium uppercase tracking-wide text-text-muted">
            Top Domains Today
          </h3>
        </div>

        {isLoading ? (
          <div className="space-y-2">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="h-7 rounded bg-border/30 animate-pulse" />
            ))}
          </div>
        ) : topDomains.length === 0 ? (
          <p className="text-sm text-text-muted italic">No domains tracked yet today.</p>
        ) : (
          <div className="relative">
            {/* Scrollable list — shows ALL tracked domains, capped in height */}
            <div
              className="space-y-2 overflow-y-auto pr-1"
              style={{ maxHeight: '400px' }}
            >
              {topDomains.map((entry) => {
                const pct = todayTotal > 0 ? (entry.minutes / todayTotal) * 100 : 0
                // Category resolved live from current rules — not from stored data
                const cat = resolveCategory(entry.domain, rules)
                const cfg = CATEGORY_CONFIG[cat]
                return (
                  <div key={entry.domain} className="flex items-center gap-3">
                    {/* Category colour dot */}
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: cfg.color }}
                    />

                    {/* Domain name */}
                    <span className="text-sm text-text font-medium truncate flex-1 min-w-0">
                      {entry.domain}
                    </span>

                    {/* Inline progress bar */}
                    <div className="w-28 h-1.5 bg-border/50 rounded-full overflow-hidden shrink-0">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{ width: `${pct}%`, backgroundColor: cfg.color }}
                      />
                    </div>

                    {/* Time + category badge */}
                    <span className="text-xs tabular-nums text-text-muted w-12 text-right shrink-0">
                      {formatMinutes(entry.minutes)}
                    </span>
                    <span
                      className="text-[10px] font-semibold px-1.5 py-0.5 rounded-full border hidden sm:inline"
                      style={{
                        color: cfg.color,
                        borderColor: cfg.color + '55',
                        backgroundColor: cfg.color + '18',
                      }}
                    >
                      {cfg.label}
                    </span>
                  </div>
                )
              })}
            </div>

            {/* Fade-out hint — only visible when there's overflow to scroll */}
            {topDomains.length > 8 && (
              <div
                className="pointer-events-none absolute bottom-0 left-0 right-0 h-6 rounded-b"
                style={{
                  background:
                    'linear-gradient(to bottom, transparent, var(--surface))',
                }}
              />
            )}
          </div>
        )}
      </Card>

      {/* ── 7-Day History ── */}
      <Card>
        <div className="flex items-center gap-2 mb-5">
          <TrendingUp size={16} className="text-accent" />
          <h3 className="text-xs font-medium uppercase tracking-wide text-text-muted">
            7-Day History
          </h3>
          <BarChart2 size={14} className="text-text-muted ml-auto" />
        </div>

        {isLoading ? (
          <div className="flex items-end gap-2 h-24">
            {[...Array(7)].map((_, i) => (
              <div
                key={i}
                className="flex-1 bg-border/30 rounded-t animate-pulse"
                style={{ height: `${30 + i * 10}%` }}
              />
            ))}
          </div>
        ) : (
          <div className="flex items-end gap-1.5">
            {dayKeys.map((dk) => {
              const entries = weekData[dk]?.entries ?? []
              const total = entries.reduce((s, e) => s + e.minutes, 0)
              // Compute totals with live rules for correct stacked-bar colours
              const totals = sumByCategory(entries, rules)
              const heightPct = (total / weekMaxMins) * 100
              const isToday = dk === today
              const label = formatDayLabel(dk)

              return (
                <div key={dk} className="flex-1 flex flex-col items-center gap-1.5">
                  {/* Stacked bar column */}
                  <div
                    className="w-full relative group"
                    style={{ height: '80px' }}
                    title={`${label}: ${formatMinutes(total)}`}
                  >
                    {/* Tooltip on hover */}
                    <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1.5 hidden group-hover:flex flex-col items-center z-10 pointer-events-none">
                      <div className="bg-surface border border-border rounded-lg px-2.5 py-1.5 text-[11px] text-text shadow-sm whitespace-nowrap">
                        <span className="font-semibold">{label}</span>
                        <br />
                        {total === 0
                          ? 'No data'
                          : CATEGORY_ORDER.filter((c) => totals[c] > 0).map((c) => (
                              <span key={c} className="block">
                                {CATEGORY_CONFIG[c].label}: {formatMinutes(totals[c])}
                              </span>
                            ))}
                      </div>
                      <div className="w-1.5 h-1.5 bg-border rotate-45 -mt-1" />
                    </div>

                    {/* Bar itself — fills from bottom */}
                    <div
                      className="absolute bottom-0 left-0 right-0 rounded-t overflow-hidden transition-all duration-500"
                      style={{ height: total === 0 ? '4px' : `${heightPct}%` }}
                    >
                      {total === 0 ? (
                        <div className="h-full bg-border/30 rounded-t" />
                      ) : (
                        <div className="h-full flex flex-col-reverse">
                          {CATEGORY_ORDER.map((cat) => {
                            const mins = totals[cat]
                            if (mins === 0) return null
                            const pct = (mins / total) * 100
                            return (
                              <div
                                key={cat}
                                style={{
                                  height: `${pct}%`,
                                  backgroundColor: CATEGORY_CONFIG[cat].color,
                                }}
                                className="w-full"
                              />
                            )
                          })}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Day label */}
                  <span
                    className={`text-[10px] font-medium text-center leading-tight ${
                      isToday ? 'text-accent font-semibold' : 'text-text-muted'
                    }`}
                  >
                    {isToday ? 'Today' : label.split(' ')[0]}
                  </span>
                </div>
              )
            })}
          </div>
        )}

        {/* Week total */}
        {!isLoading && (
          <div className="mt-4 pt-4 border-t border-border flex justify-between text-xs text-text-muted">
            <span>7-day total</span>
            <span className="font-semibold text-text tabular-nums">
              {formatMinutes(
                dayKeys.reduce(
                  (s, dk) =>
                    s + (weekData[dk]?.entries ?? []).reduce((es, e) => es + e.minutes, 0),
                  0
                )
              )}
            </span>
          </div>
        )}
      </Card>
    </div>
  )
}
