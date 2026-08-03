import { useState } from 'react'
import { Plus, X, Flame, Target, ChevronUp, ChevronDown } from 'lucide-react'
import { useStorage } from '../storage/useStorage'
import Card from '../components/Card'
import ProgressBar from '../components/ProgressBar'
import StatChip from '../components/StatChip'
import { DEFAULT_GOALS } from './Goals'
import { DEFAULT_HABITS, calculateStreak, getHabitEmoji } from '../utils/habitUtils'
import type { Task, Goal, Habit } from '../types'

// ===== Helpers =====

function getGreeting(): string {
  const hour = new Date().getHours()
  if (hour < 5) return 'Late night'
  if (hour < 12) return 'Good morning'
  if (hour < 17) return 'Good afternoon'
  if (hour < 21) return 'Good evening'
  return 'Good night'
}

function getTodayKey(): string {
  return new Date().toISOString().slice(0, 10) // "2026-07-23"
}

function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7)
}

// ===== Quotes =====

const QUOTES = [
  { text: "The only way to do great work is to love what you do.", author: "Steve Jobs" },
  { text: "Code is like humor. When you have to explain it, it's bad.", author: "Cory House" },
  { text: "First, solve the problem. Then, write the code.", author: "John Johnson" },
  { text: "Discipline is choosing between what you want now and what you want most.", author: "Abraham Lincoln" },
  { text: "Small daily improvements over time lead to stunning results.", author: "Robin Sharma" },
  { text: "The best time to plant a tree was 20 years ago. The second best time is now.", author: "Chinese Proverb" },
  { text: "What gets measured gets managed.", author: "Peter Drucker" },
  { text: "Consistency is what transforms average into excellence.", author: "Unknown" },
  { text: "Don't watch the clock; do what it does. Keep going.", author: "Sam Levenson" },
  { text: "Success is the sum of small efforts, repeated day in and day out.", author: "Robert Collier" },
]

function getDailyQuote() {
  const now = new Date()
  const start = new Date(now.getFullYear(), 0, 0)
  const dayOfYear = Math.floor((now.getTime() - start.getTime()) / 86400000)
  return QUOTES[dayOfYear % QUOTES.length]
}

const DEFAULT_TASKS: Task[] = []

// ===== Component =====

export default function Dashboard() {
  const todayKey = getTodayKey()

  // Persisted state
  const [tasks, setTasks] = useStorage<Task[]>(`tasks-${todayKey}`, DEFAULT_TASKS)
  const [goals] = useStorage<Goal[]>('ashish-os-goals', DEFAULT_GOALS)
  const [topGoalId, setTopGoalId] = useStorage<string>('ashish-os-top-goal-id', DEFAULT_GOALS[0]?.id || '')
  const [habits] = useStorage<Habit[]>('ashish-os-habits', DEFAULT_HABITS)
  const [userName] = useStorage<string>('userName', '')

  // Find currently pinned top goal
  const activeTopGoal = goals.find((g) => g.id === topGoalId) || goals[0]

  // Local state
  const [newTaskTitle, setNewTaskTitle] = useState('')
  const [isSelectingGoal, setIsSelectingGoal] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editDraft, setEditDraft] = useState('')

  // Computed
  const completedCount = tasks.filter((t) => t.completed).length
  const totalCount = tasks.length
  const progressPercent = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0
  const quote = getDailyQuote()
  const greeting = getGreeting()

  // ── Handlers ──

  function addTask() {
    const title = newTaskTitle.trim()
    if (!title) return
    const task: Task = {
      id: generateId(),
      title,
      completed: false,
      createdAt: new Date().toISOString(),
    }
    setTasks((prev) => [...prev, task])
    setNewTaskTitle('')
  }

  function toggleTask(id: string) {
    setTasks((prev) =>
      prev.map((t) => (t.id === id ? { ...t, completed: !t.completed } : t))
    )
  }

  function removeTask(id: string) {
    setTasks((prev) => prev.filter((t) => t.id !== id))
  }

  function updateTitle(id: string, title: string) {
    const trimmed = title.trim()
    if (trimmed) {
      setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, title: trimmed } : t)))
    }
    setEditingId(null)
  }

  function moveTask(id: string, direction: 'up' | 'down') {
    setTasks((prev) => {
      const idx = prev.findIndex((t) => t.id === id)
      if (idx < 0) return prev
      const swapIdx = direction === 'up' ? idx - 1 : idx + 1
      if (swapIdx < 0 || swapIdx >= prev.length) return prev
      const next = [...prev]
      ;[next[idx], next[swapIdx]] = [next[swapIdx], next[idx]]
      return next
    })
  }

  // ===== Render =====

  return (
    <div className="space-y-6">
      {/* ── Greeting ── */}
      <div>
        <h2 className="text-2xl font-semibold text-text">
          {greeting}, <span className="text-accent">{userName || 'there'}</span> 👋
        </h2>
        <p className="text-sm text-text-muted mt-1">
          {new Date().toLocaleDateString('en-IN', {
            weekday: 'long',
            year: 'numeric',
            month: 'long',
            day: 'numeric',
          })}
        </p>
      </div>

      {/* ── Top-level Goal ── */}
      <Card>
        <div className="flex items-center justify-between">
          <h3 className="text-xs font-medium uppercase tracking-wide text-text-muted flex items-center gap-1.5">
            <Target size={14} className="text-accent" /> Current Top Goal
          </h3>
          <button
            onClick={() => setIsSelectingGoal(!isSelectingGoal)}
            className="text-xs text-text-muted hover:text-accent transition-colors duration-150"
          >
            {isSelectingGoal ? 'Done' : 'Change Goal'}
          </button>
        </div>

        {isSelectingGoal ? (
          <div className="mt-3 space-y-2">
            <label className="text-xs text-text-muted">Select goal to feature on Dashboard:</label>
            <select
              value={activeTopGoal?.id || ''}
              onChange={(e) => {
                setTopGoalId(e.target.value)
                setIsSelectingGoal(false)
              }}
              className="w-full px-3 py-2 text-sm bg-bg border border-border rounded-lg text-text focus:outline-none focus:border-accent"
            >
              {goals.map((g) => (
                <option key={g.id} value={g.id}>
                  [{g.year}] {g.title}
                </option>
              ))}
            </select>
          </div>
        ) : (
          <div className="mt-2.5 flex items-center gap-2.5">
            {activeTopGoal ? (
              <>
                <span className="px-2.5 py-0.5 text-xs font-semibold rounded-full bg-accent/10 border border-accent/20 text-accent shrink-0">
                  {activeTopGoal.year}
                </span>
                <p className="text-base font-semibold text-text leading-snug">
                  {activeTopGoal.title}
                </p>
              </>
            ) : (
              <p className="text-sm text-text-muted italic">
                No goal selected. Go to Goals section to create one.
              </p>
            )}
          </div>
        )}
      </Card>

      {/* ── Today's Mission Checklist ── */}
      <Card>
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-xs font-medium uppercase tracking-wide text-text-muted">
            ✅ Today's Missions
          </h3>
          <span className="text-xs tabular-nums text-text-muted">
            {completedCount}/{totalCount}
          </span>
        </div>

        {/* Progress bar */}
        <ProgressBar
          value={progressPercent}
          label={`${progressPercent}%`}
          className="mb-4"
        />

        {/* Task list */}
        <div className="space-y-1.5">
          {tasks.map((task, idx) => (
            <div
              key={task.id}
              className="group flex items-center gap-2 px-3 py-2 rounded-lg
                         hover:bg-bg transition-colors duration-150"
            >
              {/* Checkbox */}
              <button
                onClick={() => toggleTask(task.id)}
                className={`
                  w-[18px] h-[18px] rounded border-2 shrink-0
                  flex items-center justify-center
                  transition-all duration-150
                  ${
                    task.completed
                      ? 'bg-accent border-accent'
                      : 'border-border hover:border-accent'
                  }
                `}
              >
                {task.completed && (
                  <svg width="10" height="8" viewBox="0 0 10 8" fill="none">
                    <path
                      d="M1 4L3.5 6.5L9 1"
                      stroke="white"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                )}
              </button>

              {/* Title — click to edit inline */}
              {editingId === task.id ? (
                <input
                  autoFocus
                  type="text"
                  value={editDraft}
                  onChange={(e) => setEditDraft(e.target.value)}
                  onBlur={() => updateTitle(task.id, editDraft)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') updateTitle(task.id, editDraft)
                    if (e.key === 'Escape') setEditingId(null)
                  }}
                  className="flex-1 text-sm bg-transparent border-b border-accent
                             text-text focus:outline-none py-0.5 min-w-0"
                />
              ) : (
                <span
                  onClick={() => { setEditingId(task.id); setEditDraft(task.title) }}
                  className={`flex-1 text-sm cursor-text transition-all duration-150 min-w-0 ${
                    task.completed
                      ? 'line-through text-text-muted'
                      : 'text-text hover:text-accent'
                  }`}
                >
                  {task.title}
                </span>
              )}

              {/* ↑↓ reorder — hover-only */}
              <div className="opacity-0 group-hover:opacity-100 flex flex-col gap-px shrink-0 transition-opacity duration-150">
                <button
                  onClick={() => moveTask(task.id, 'up')}
                  disabled={idx === 0}
                  className="p-0.5 text-text-muted hover:text-accent disabled:opacity-20
                             transition-colors duration-150 rounded"
                  title="Move up"
                >
                  <ChevronUp size={13} />
                </button>
                <button
                  onClick={() => moveTask(task.id, 'down')}
                  disabled={idx === tasks.length - 1}
                  className="p-0.5 text-text-muted hover:text-accent disabled:opacity-20
                             transition-colors duration-150 rounded"
                  title="Move down"
                >
                  <ChevronDown size={13} />
                </button>
              </div>

              {/* Delete button */}
              <button
                onClick={() => removeTask(task.id)}
                className="opacity-0 group-hover:opacity-100 p-0.5 text-text-muted
                           hover:text-red-400 transition-all duration-150"
              >
                <X size={14} />
              </button>
            </div>
          ))}
        </div>

        {/* Empty state */}
        {tasks.length === 0 && (
          <p className="text-sm text-text-muted text-center py-4 italic">
            No missions yet — add your first task below.
          </p>
        )}

        {/* Add task input */}
        <div className="mt-3 flex gap-2">
          <input
            type="text"
            value={newTaskTitle}
            onChange={(e) => setNewTaskTitle(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && addTask()}
            placeholder="Add a mission..."
            className="flex-1 px-3 py-2 text-sm bg-bg border border-border rounded-lg
                       text-text placeholder:text-text-muted/50
                       focus:outline-none focus:border-accent transition-colors duration-150"
          />
          <button
            onClick={addTask}
            disabled={!newTaskTitle.trim()}
            className="px-3 py-2 bg-accent text-white rounded-lg
                       hover:opacity-90 disabled:opacity-40 transition-opacity duration-150"
          >
            <Plus size={16} />
          </button>
        </div>
      </Card>

      {/* ── Streak Strip ── */}
      <Card>
        <div className="flex items-center gap-2 mb-3">
          <Flame size={16} className="text-accent" />
          <h3 className="text-xs font-medium uppercase tracking-wide text-text-muted">
            Active Streaks
          </h3>
        </div>
        <div className="flex flex-wrap gap-3">
          {habits.map((habit) => {
            const streak = calculateStreak(habit.completedDates)
            const emoji = getHabitEmoji(habit.name)

            return (
              <StatChip
                key={habit.id}
                emoji={emoji}
                label={habit.name}
                days={streak}
                fill={Math.min(streak / 30, 1)}
              />
            )
          })}
        </div>
        {habits.length === 0 && (
          <p className="text-[11px] text-text-muted mt-1 italic">
            No active habits. Add habits in the Habits section to track streaks here.
          </p>
        )}
      </Card>

      {/* ── Daily Quote ── */}
      <Card className="border-l-2 border-l-accent">
        <p className="text-sm text-text leading-relaxed italic">
          "{quote.text}"
        </p>
        <p className="text-xs text-text-muted mt-2">
          — {quote.author}
        </p>
      </Card>
    </div>
  )
}
