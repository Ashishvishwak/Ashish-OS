import type { Habit } from '../types'

/**
 * Format a Date object to YYYY-MM-DD in local timezone
 */
export function formatDateKey(d: Date): string {
  const year = d.getFullYear()
  const month = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

/**
 * Get array of last 30 date strings [30 days ago, ..., yesterday, today]
 */
export function getLast30Days(): string[] {
  const dates: string[] = []
  const today = new Date()
  for (let i = 29; i >= 0; i--) {
    const d = new Date(today)
    d.setDate(d.getDate() - i)
    dates.push(formatDateKey(d))
  }
  return dates
}

/**
 * Calculate current consecutive streak ending today (or yesterday if today is incomplete)
 */
export function calculateStreak(completedDates: string[] = []): number {
  const dateSet = new Set(completedDates)
  const today = new Date()
  const todayStr = formatDateKey(today)

  const yesterday = new Date(today)
  yesterday.setDate(yesterday.getDate() - 1)
  const yesterdayStr = formatDateKey(yesterday)

  let startDate: Date

  if (dateSet.has(todayStr)) {
    startDate = today
  } else if (dateSet.has(yesterdayStr)) {
    startDate = yesterday
  } else {
    return 0
  }

  let streak = 0
  const curr = new Date(startDate)

  while (dateSet.has(formatDateKey(curr))) {
    streak++
    curr.setDate(curr.getDate() - 1)
  }

  return streak
}

/**
 * Helper to generate recent completed date arrays for realistic initial dummy data
 */
function generatePastCompletedDates(daysBackCount: number): string[] {
  const dates: string[] = []
  const today = new Date()
  for (let i = 0; i < daysBackCount; i++) {
    const d = new Date(today)
    d.setDate(d.getDate() - i)
    dates.push(formatDateKey(d))
  }
  return dates
}

/**
 * Default starter habits pre-populated with active streaks
 */
export const DEFAULT_HABITS: Habit[] = [
  { id: 'habit-1', name: 'Coding', completedDates: generatePastCompletedDates(21) },
  { id: 'habit-2', name: 'Reading', completedDates: generatePastCompletedDates(14) },
  { id: 'habit-3', name: 'Gym', completedDates: generatePastCompletedDates(9) },
  { id: 'habit-4', name: 'Content', completedDates: generatePastCompletedDates(16) },
]

/**
 * Helper to get emoji icon for habit name
 */
export function getHabitEmoji(name: string): string {
  const lower = name.toLowerCase()
  if (lower.includes('code') || lower.includes('dev') || lower.includes('program')) return '💻'
  if (lower.includes('read') || lower.includes('book')) return '📖'
  if (lower.includes('gym') || lower.includes('workout') || lower.includes('exercise') || lower.includes('fit')) return '🏋️'
  if (lower.includes('content') || lower.includes('post') || lower.includes('write')) return '📝'
  if (lower.includes('meditat') || lower.includes('mind')) return '🧘'
  if (lower.includes('water') || lower.includes('drink')) return '💧'
  if (lower.includes('sleep')) return '😴'
  return '⚡'
}
