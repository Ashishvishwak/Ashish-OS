// ===== Ashish OS — Shared Type Definitions =====
// Add interfaces here as sections are built (Steps 4–11).

export interface Task {
  id: string
  title: string
  completed: boolean
  createdAt: string
}

export interface Goal {
  id: string
  year: number
  title: string
  parentId: string | null
}

export interface Habit {
  id: string
  name: string
  /** ISO date strings (YYYY-MM-DD) of completed days */
  completedDates: string[]
}

export interface Topic {
  id: string
  name: string
  progress: number
  notes: string
  videos: string
  projects: string
  revision: string
}

export interface Project {
  id: string
  name: string
  progress: number
  githubUrl: string
  liveUrl: string
  notes: string
  lessons: string
}

export interface Book {
  id: string
  title: string
  status: 'Not Started' | 'In Progress' | 'Finished'
  progress: number
  notes: string
  quotes: string
  summary: string
  lessons: string
}

export interface FinanceEntry {
  id: string
  month: string // "2026-07"
  income: number
  expense: number
  investment: number
}

export interface WeeklyReviewEntry {
  id: string
  weekKey: string // ISO week, e.g. "2026-W30"
  learned: string
  wastedTime: string
  earnedMoney: string
  shouldStop: string
  shouldContinue: string
  biggestWin: string
  biggestMistake: string
  createdAt: string
}

// ── Activity Tracking (background service worker) ──

/** The categories for a tracked domain. */
export type ActivityCategory = 'Work' | 'Focus' | 'Learning' | 'Timepass' | 'Uncategorized'

/**
 * A single user-defined mapping from a domain pattern to a category.
 * Pattern matching: exact hostname OR a suffix wildcard (e.g. "*.notion.so").
 * Stored in chrome.storage.local under key `categoryRules`.
 */
export interface CategoryRule {
  id: string
  /** Domain or pattern, e.g. "github.com" or "*.udemy.com" */
  pattern: string
  category: ActivityCategory
}

/**
 * One domain's accumulated time for a single day.
 *
 * NOTE: `category` is intentionally NOT stored here.
 * It is computed dynamically at render time by matching `domain` against the
 * current `CategoryRules` list. This ensures editing a rule immediately
 * re-categorises all previously-logged minutes without waiting for a new tick.
 */
export interface ActivityEntry {
  /** Hostname only, e.g. "github.com" */
  domain: string
  /** Total minutes tracked on this domain today */
  minutes: number
}

/**
 * All activity for a single calendar day.
 * Stored in chrome.storage.local under key `activity-YYYY-MM-DD`.
 */
export interface DailyActivity {
  /** ISO date string, e.g. "2026-07-29" */
  date: string
  entries: ActivityEntry[]
}

/** Theme preference stored in Settings. */
export type ThemeMode = 'light' | 'dark' | 'system'
