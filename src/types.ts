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
