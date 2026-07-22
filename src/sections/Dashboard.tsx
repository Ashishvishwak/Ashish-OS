import { useState } from 'react'
import { Plus, X, Flame } from 'lucide-react'
import { useStorage } from '../storage/useStorage'
import Card from '../components/Card'
import ProgressBar from '../components/ProgressBar'
import StatChip from '../components/StatChip'
import type { Task } from '../types'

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
  // Deterministic quote based on day of year so it stays consistent all day
  const now = new Date()
  const start = new Date(now.getFullYear(), 0, 0)
  const dayOfYear = Math.floor((now.getTime() - start.getTime()) / 86400000)
  return QUOTES[dayOfYear % QUOTES.length]
}

// ===== Streak data (stored per-habit, editable later in Habits section) =====

interface StreakData {
  coding: number
  reading: number
  gym: number
  content: number
}

const DEFAULT_STREAKS: StreakData = {
  coding: 0,
  reading: 0,
  gym: 0,
  content: 0,
}

// ===== Component =====

export default function Dashboard() {
  const todayKey = getTodayKey()

  // Persisted state
  const [tasks, setTasks] = useStorage<Task[]>(`tasks-${todayKey}`, [])
  const [topGoal, setTopGoal] = useStorage<string>('dashboard-top-goal', '')
  const [streaks] = useStorage<StreakData>('dashboard-streaks', DEFAULT_STREAKS)

  // Local state
  const [newTaskTitle, setNewTaskTitle] = useState('')
  const [isEditingGoal, setIsEditingGoal] = useState(false)
  const [goalDraft, setGoalDraft] = useState(topGoal)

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

  function saveGoal() {
    setTopGoal(goalDraft)
    setIsEditingGoal(false)
  }

  // ===== Render =====

  return (
    <div className="space-y-6">
      {/* ── Greeting ── */}
      <div>
        <h2 className="text-2xl font-semibold text-text">
          {greeting}, <span className="text-accent">Ashish</span> 👋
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
          <h3 className="text-xs font-medium uppercase tracking-wide text-text-muted">
            🎯 Current Top Goal
          </h3>
          {!isEditingGoal && (
            <button
              onClick={() => {
                setGoalDraft(topGoal)
                setIsEditingGoal(true)
              }}
              className="text-xs text-text-muted hover:text-accent transition-colors duration-150"
            >
              Edit
            </button>
          )}
        </div>
        {isEditingGoal ? (
          <div className="mt-2 flex gap-2">
            <input
              type="text"
              value={goalDraft}
              onChange={(e) => setGoalDraft(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && saveGoal()}
              placeholder="What's your #1 goal right now?"
              autoFocus
              className="flex-1 px-3 py-1.5 text-sm bg-bg border border-border rounded-lg
                         text-text placeholder:text-text-muted/50
                         focus:outline-none focus:border-accent transition-colors duration-150"
            />
            <button
              onClick={saveGoal}
              className="px-3 py-1.5 text-xs font-medium bg-accent text-white rounded-lg
                         hover:opacity-90 transition-opacity duration-150"
            >
              Save
            </button>
          </div>
        ) : (
          <p className="mt-2 text-base font-medium text-text">
            {topGoal || (
              <span className="text-text-muted italic">
                Click "Edit" to set your top goal
              </span>
            )}
          </p>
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
          {tasks.map((task) => (
            <div
              key={task.id}
              className="group flex items-center gap-3 px-3 py-2 rounded-lg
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

              {/* Title */}
              <span
                className={`flex-1 text-sm transition-all duration-150 ${
                  task.completed
                    ? 'line-through text-text-muted'
                    : 'text-text'
                }`}
              >
                {task.title}
              </span>

              {/* Delete button (visible on hover) */}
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
          <StatChip emoji="💻" label="Coding" days={streaks.coding} fill={Math.min(streaks.coding / 30, 1)} />
          <StatChip emoji="📖" label="Reading" days={streaks.reading} fill={Math.min(streaks.reading / 30, 1)} />
          <StatChip emoji="🏋️" label="Gym" days={streaks.gym} fill={Math.min(streaks.gym / 30, 1)} />
          <StatChip emoji="📝" label="Content" days={streaks.content} fill={Math.min(streaks.content / 30, 1)} />
        </div>
        <p className="text-[11px] text-text-muted mt-3">
          Streaks will auto-update from the Habits section once built.
        </p>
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
