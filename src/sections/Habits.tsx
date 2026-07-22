import { useState } from 'react'
import { Plus, Trash2, Check, Flame, Calendar } from 'lucide-react'
import { useStorage } from '../storage/useStorage'
import Card from '../components/Card'
import ProgressBar from '../components/ProgressBar'
import {
  DEFAULT_HABITS,
  formatDateKey,
  getLast30Days,
  calculateStreak,
  getHabitEmoji,
} from '../utils/habitUtils'
import type { Habit } from '../types'

function generateId(): string {
  return 'habit-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6)
}

function formatDateShort(dateStr: string): string {
  const d = new Date(dateStr + 'T00:00:00')
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

export default function Habits() {
  const [habits, setHabits] = useStorage<Habit[]>('ashish-os-habits', DEFAULT_HABITS)
  const [newHabitName, setNewHabitName] = useState('')
  const [showAddForm, setShowAddForm] = useState(false)

  const last30Days = getLast30Days()
  const todayStr = formatDateKey(new Date())

  // ── Handlers ──

  function toggleToday(habitId: string) {
    setHabits((prev) =>
      prev.map((h) => {
        if (h.id !== habitId) return h
        const dates = h.completedDates || []
        const hasToday = dates.includes(todayStr)
        const updatedDates = hasToday
          ? dates.filter((d) => d !== todayStr)
          : [...dates, todayStr]
        return { ...h, completedDates: updatedDates }
      })
    )
  }

  function handleAddHabit(e: React.FormEvent) {
    e.preventDefault()
    if (!newHabitName.trim()) return

    const newHabit: Habit = {
      id: generateId(),
      name: newHabitName.trim(),
      completedDates: [],
    }

    setHabits((prev) => [...prev, newHabit])
    setNewHabitName('')
    setShowAddForm(false)
  }

  function handleDeleteHabit(id: string) {
    setHabits((prev) => prev.filter((h) => h.id !== id))
  }

  // Today stats
  const completedTodayCount = habits.filter((h) =>
    (h.completedDates || []).includes(todayStr)
  ).length
  const totalHabits = habits.length
  const todayCompletionRate =
    totalHabits > 0 ? Math.round((completedTodayCount / totalHabits) * 100) : 0

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-semibold text-text">Habit Tracker</h2>
          <p className="text-sm text-text-muted mt-1">
            Build consistency through 30-day streak tracking.
          </p>
        </div>

        <button
          onClick={() => setShowAddForm(!showAddForm)}
          className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium bg-accent text-white rounded-lg hover:opacity-90 transition-opacity"
        >
          <Plus size={16} />
          <span>Add Habit</span>
        </button>
      </div>

      {/* Add Habit Form */}
      {showAddForm && (
        <Card className="border-accent/40 bg-accent/5">
          <form onSubmit={handleAddHabit} className="flex items-center gap-3">
            <input
              type="text"
              required
              placeholder="e.g. Read 15 pages, Drink 3L water..."
              value={newHabitName}
              onChange={(e) => setNewHabitName(e.target.value)}
              className="flex-1 px-3 py-2 text-sm bg-bg border border-border rounded-lg text-text focus:outline-none focus:border-accent"
              autoFocus
            />
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="px-3.5 py-2 text-xs font-medium text-text-muted border border-border rounded-lg hover:bg-bg"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-medium bg-accent text-white rounded-lg hover:opacity-90"
            >
              Save Habit
            </button>
          </form>
        </Card>
      )}

      {/* Today Overview Card */}
      <Card>
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <Calendar size={16} className="text-accent" />
            <h3 className="text-xs font-medium uppercase tracking-wide text-text-muted">
              Today's Completion ({todayStr})
            </h3>
          </div>
          <span className="text-xs tabular-nums text-text-muted">
            {completedTodayCount} of {totalHabits} completed
          </span>
        </div>
        <ProgressBar value={todayCompletionRate} label={`${todayCompletionRate}%`} />
      </Card>

      {/* Habit List with 30-Day Grids */}
      <div className="space-y-4">
        {habits.map((habit) => {
          const streak = calculateStreak(habit.completedDates)
          const isTodayCompleted = (habit.completedDates || []).includes(todayStr)
          const emoji = getHabitEmoji(habit.name)

          return (
            <Card key={habit.id} className="space-y-4">
              {/* Habit Header */}
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <span className="text-xl">{emoji}</span>
                  <div>
                    <h3 className="text-base font-semibold text-text leading-tight">
                      {habit.name}
                    </h3>
                    <div className="flex items-center gap-1.5 mt-0.5">
                      <Flame size={13} className="text-accent fill-accent" />
                      <span className="text-xs font-semibold tabular-nums text-accent">
                        {streak} day streak
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {/* Today Toggle Button */}
                  <button
                    onClick={() => toggleToday(habit.id)}
                    className={`
                      inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all duration-150
                      ${
                        isTodayCompleted
                          ? 'bg-accent text-white shadow-sm'
                          : 'bg-bg border border-border text-text hover:border-accent hover:text-accent'
                      }
                    `}
                  >
                    <Check size={14} />
                    <span>{isTodayCompleted ? 'Completed Today' : 'Mark Today'}</span>
                  </button>

                  {/* Delete Button */}
                  <button
                    onClick={() => handleDeleteHabit(habit.id)}
                    title="Delete Habit"
                    className="p-1.5 text-text-muted hover:text-red-400 hover:bg-bg rounded-lg transition-colors"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>

              {/* 30-Day Activity Grid */}
              <div>
                <div className="flex items-center justify-between text-[11px] text-text-muted mb-2">
                  <span>30 days ago ({formatDateShort(last30Days[0])})</span>
                  <span>Today ({formatDateShort(todayStr)})</span>
                </div>

                <div
                  className="gap-1 sm:gap-1.5"
                  style={{ display: 'grid', gridTemplateColumns: 'repeat(30, minmax(0, 1fr))' }}
                >
                  {last30Days.map((dateStr) => {
                    const isDone = (habit.completedDates || []).includes(dateStr)
                    const isToday = dateStr === todayStr

                    return (
                      <button
                        key={dateStr}
                        onClick={() => {
                          if (isToday) toggleToday(habit.id)
                        }}
                        disabled={!isToday}
                        title={`${formatDateShort(dateStr)}${isToday ? ' (Today - Click to toggle)' : ''}`}
                        className={`
                          aspect-square rounded-sm transition-all duration-150 relative group
                          ${
                            isDone
                              ? 'bg-accent border border-accent'
                              : 'bg-bg border border-border/80'
                          }
                          ${
                            isToday
                              ? 'ring-2 ring-accent/40 cursor-pointer hover:scale-110'
                              : 'cursor-default'
                          }
                        `}
                      />
                    )
                  })}
                </div>
              </div>
            </Card>
          )
        })}

        {habits.length === 0 && (
          <Card className="text-center py-12">
            <Flame size={32} className="mx-auto text-text-muted/40 mb-3" />
            <p className="text-sm text-text-muted font-medium">No habits being tracked.</p>
            <p className="text-xs text-text-muted mt-1">
              Click "Add Habit" to start building your daily streaks.
            </p>
          </Card>
        )}
      </div>
    </div>
  )
}
