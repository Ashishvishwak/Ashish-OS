import { useState } from 'react'
import { Plus, Trash2, Pin, Target, CornerDownRight } from 'lucide-react'
import { useStorage } from '../storage/useStorage'
import Card from '../components/Card'
import type { Goal } from '../types'

export const DEFAULT_GOALS: Goal[] = [
  {
    id: 'goal-2030-1',
    year: 2030,
    title: 'Build $10k/mo Autonomous AI Product Ecosystem & Achieve Financial Freedom',
    parentId: null,
  },
  {
    id: 'goal-2026-1',
    year: 2026,
    title: 'Ship Ashish OS Chrome Extension & Reach 5,000 Active Users',
    parentId: 'goal-2030-1',
  },
  {
    id: 'goal-2026-2',
    year: 2026,
    title: 'Master Full-Stack AI Engineering & Advanced System Architecture',
    parentId: 'goal-2030-1',
  },
  {
    id: 'goal-2026-3',
    year: 2026,
    title: 'Build in Public: 100 Days of Shipping & Daily Content',
    parentId: 'goal-2026-1',
  },
]

function generateId(): string {
  return 'goal-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6)
}

export default function Goals() {
  const [goals, setGoals] = useStorage<Goal[]>('ashish-os-goals', DEFAULT_GOALS)
  const [topGoalId, setTopGoalId] = useStorage<string>('ashish-os-top-goal-id', DEFAULT_GOALS[0]?.id || '')

  // Form state
  const [title, setTitle] = useState('')
  const [year, setYear] = useState<number>(new Date().getFullYear())
  const [parentId, setParentId] = useState<string>('none')
  const [showAddForm, setShowAddForm] = useState(false)

  // ── Handlers ──

  function handleAddGoal(e: React.FormEvent) {
    e.preventDefault()
    if (!title.trim()) return

    const newGoal: Goal = {
      id: generateId(),
      year: Number(year) || new Date().getFullYear(),
      title: title.trim(),
      parentId: parentId === 'none' ? null : parentId,
    }

    setGoals((prev) => [...prev, newGoal])

    // If no top goal selected yet, default to this one if top level
    if (!topGoalId) {
      setTopGoalId(newGoal.id)
    }

    setTitle('')
    setParentId('none')
    setShowAddForm(false)
  }

  function handleDeleteGoal(id: string) {
    // Re-parent children of deleted goal to its parent
    const targetGoal = goals.find((g) => g.id === id)
    const newParentId = targetGoal ? targetGoal.parentId : null

    setGoals((prev) =>
      prev
        .filter((g) => g.id !== id)
        .map((g) => (g.parentId === id ? { ...g, parentId: newParentId } : g))
    )

    if (topGoalId === id) {
      const remaining = goals.filter((g) => g.id !== id)
      setTopGoalId(remaining[0]?.id || '')
    }
  }

  function handleAddSubgoal(parentGoalId: string) {
    setParentId(parentGoalId)
    setShowAddForm(true)
  }

  // Helper to render tree node recursively
  function renderGoalNode(goal: Goal, depth = 0) {
    const children = goals.filter((g) => g.parentId === goal.id)
    const isPinned = topGoalId === goal.id

    return (
      <div key={goal.id} className="relative group">
        <div
          className={`
            flex items-center justify-between gap-4 p-4 rounded-card border transition-all duration-150
            ${
              isPinned
                ? 'bg-accent/5 border-accent/40 shadow-sm'
                : 'bg-surface border-border hover:border-text-muted/30'
            }
          `}
        >
          <div className="flex items-center gap-3 min-w-0 flex-1">
            {depth > 0 && (
              <CornerDownRight size={16} className="text-text-muted shrink-0 ml-1" />
            )}
            
            <span className="px-2.5 py-0.5 text-xs font-semibold rounded-full bg-bg border border-border text-accent shrink-0">
              {goal.year}
            </span>

            <span className="text-sm font-medium text-text truncate">
              {goal.title}
            </span>

            {isPinned && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-semibold bg-accent text-white rounded-full shrink-0">
                <Pin size={10} className="fill-white" />
                Top Goal
              </span>
            )}
          </div>

          <div className="flex items-center gap-1 shrink-0 opacity-80 group-hover:opacity-100 transition-opacity">
            {!isPinned && (
              <button
                onClick={() => setTopGoalId(goal.id)}
                title="Pin as Top Goal on Dashboard"
                className="p-1.5 rounded-lg text-text-muted hover:text-accent hover:bg-bg transition-colors"
              >
                <Pin size={14} />
              </button>
            )}

            <button
              onClick={() => handleAddSubgoal(goal.id)}
              title="Add Sub-goal"
              className="p-1.5 rounded-lg text-text-muted hover:text-accent hover:bg-bg transition-colors"
            >
              <Plus size={14} />
            </button>

            <button
              onClick={() => handleDeleteGoal(goal.id)}
              title="Delete goal"
              className="p-1.5 rounded-lg text-text-muted hover:text-red-400 hover:bg-bg transition-colors"
            >
              <Trash2 size={14} />
            </button>
          </div>
        </div>

        {/* Children Sub-tree */}
        {children.length > 0 && (
          <div className="ml-6 pl-4 border-l-2 border-border/60 mt-2 space-y-2 relative">
            {children.map((child) => renderGoalNode(child, depth + 1))}
          </div>
        )}
      </div>
    )
  }

  // Top level goals (parentId === null or pointing to invalid parent)
  const rootGoals = goals.filter(
    (g) => !g.parentId || !goals.some((parent) => parent.id === g.parentId)
  )

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-semibold text-text">Goals Hierarchy</h2>
          <p className="text-sm text-text-muted mt-1">
            Map long-term visions down to actionable milestones.
          </p>
        </div>

        <button
          onClick={() => setShowAddForm(!showAddForm)}
          className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium bg-accent text-white rounded-lg hover:opacity-90 transition-opacity"
        >
          <Plus size={16} />
          <span>Add Goal</span>
        </button>
      </div>

      {/* Add Goal Form Drawer */}
      {showAddForm && (
        <Card className="border-accent/40 bg-accent/5">
          <form onSubmit={handleAddGoal} className="space-y-4">
            <h3 className="text-sm font-semibold text-text flex items-center gap-2">
              <Target size={16} className="text-accent" />
              Add New Goal
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div className="md:col-span-2">
                <label className="block text-xs font-medium text-text-muted mb-1">
                  Goal Title
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Master System Architecture"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-bg border border-border rounded-lg text-text focus:outline-none focus:border-accent"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-text-muted mb-1">
                  Target Year
                </label>
                <input
                  type="number"
                  required
                  min={2020}
                  max={2100}
                  value={year}
                  onChange={(e) => setYear(Number(e.target.value))}
                  className="w-full px-3 py-2 text-sm bg-bg border border-border rounded-lg text-text focus:outline-none focus:border-accent"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-text-muted mb-1">
                Parent Goal (Hierarchy Nesting)
              </label>
              <select
                value={parentId}
                onChange={(e) => setParentId(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-bg border border-border rounded-lg text-text focus:outline-none focus:border-accent"
              >
                <option value="none">None (Top-Level Long-Term Vision)</option>
                {goals.map((g) => (
                  <option key={g.id} value={g.id}>
                    [{g.year}] {g.title}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowAddForm(false)}
                className="px-3.5 py-1.5 text-xs font-medium text-text-muted border border-border rounded-lg hover:bg-bg"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-3.5 py-1.5 text-xs font-medium bg-accent text-white rounded-lg hover:opacity-90"
              >
                Save Goal
              </button>
            </div>
          </form>
        </Card>
      )}

      {/* Goal Tree */}
      <div className="space-y-4">
        {rootGoals.length > 0 ? (
          rootGoals.map((rootGoal) => renderGoalNode(rootGoal, 0))
        ) : (
          <Card className="text-center py-12">
            <Target size={32} className="mx-auto text-text-muted/40 mb-3" />
            <p className="text-sm text-text-muted font-medium">No goals set yet.</p>
            <p className="text-xs text-text-muted mt-1">
              Click "Add Goal" to set your first vision milestone.
            </p>
          </Card>
        )}
      </div>
    </div>
  )
}
