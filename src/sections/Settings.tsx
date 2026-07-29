import { useEffect, useState } from 'react'
import { Moon, Sun, Monitor, User, Plus, Trash2, Tag, RotateCcw, Database } from 'lucide-react'
import { useStorage } from '../storage/useStorage'
import Card from '../components/Card'
import { clearActivityData } from '../utils/activitySeed'
import type { CategoryRule, ActivityCategory } from '../types'

type ThemeMode = 'light' | 'dark' | 'system'

const CATEGORIES: ActivityCategory[] = ['Focus', 'Learning', 'Timepass']

const CATEGORY_COLORS: Record<ActivityCategory, string> = {
  Focus:        'bg-blue-500/10 text-blue-500 border-blue-500/20',
  Learning:     'bg-accent/10 text-accent border-accent/20',
  Timepass:     'bg-orange-400/10 text-orange-400 border-orange-400/20',
  Uncategorized:'bg-border/40 text-text-muted border-border',
}

const DEFAULT_RULES: CategoryRule[] = [
  { id: 'r1', pattern: 'github.com',    category: 'Focus' },
  { id: 'r2', pattern: 'stackoverflow.com', category: 'Focus' },
  { id: 'r3', pattern: '*.udemy.com',   category: 'Learning' },
  { id: 'r4', pattern: 'youtube.com',   category: 'Timepass' },
  { id: 'r5', pattern: 'twitter.com',   category: 'Timepass' },
]

function generateRuleId(): string {
  return 'rule-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5)
}

function getSystemPreference(): 'light' | 'dark' {
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

function applyTheme(mode: ThemeMode) {
  const resolved: 'light' | 'dark' = mode === 'system' ? getSystemPreference() : mode
  const root = document.documentElement
  if (resolved === 'dark') {
    root.classList.add('dark')
  } else {
    root.classList.remove('dark')
  }
}

export default function SettingsSection() {
  const [themeMode, setThemeMode] = useStorage<ThemeMode>('ashish-os-theme', 'light')
  const [userName, setUserName] = useStorage<string>('userName', '')
  const [nameDraft, setNameDraft] = useState(userName)

  // Category rules
  const [rules, setRules] = useStorage<CategoryRule[]>('categoryRules', DEFAULT_RULES)
  const [newPattern, setNewPattern] = useState('')
  const [newCategory, setNewCategory] = useState<ActivityCategory>('Focus')
  const [resetStatus, setResetStatus] = useState<'idle' | 'confirm' | 'done'>('idle')

  function handleAddRule(e: React.FormEvent) {
    e.preventDefault()
    const pattern = newPattern.trim().toLowerCase()
    if (!pattern) return
    // Prevent duplicates
    if (rules.some((r) => r.pattern.toLowerCase() === pattern)) {
      setNewPattern('')
      return
    }
    setRules((prev) => [...prev, { id: generateRuleId(), pattern, category: newCategory }])
    setNewPattern('')
  }

  function handleDeleteRule(id: string) {
    setRules((prev) => prev.filter((r) => r.id !== id))
  }

  function handleCategoryChange(id: string, category: ActivityCategory) {
    setRules((prev) => prev.map((r) => (r.id === id ? { ...r, category } : r)))
  }

  async function handleReset() {
    if (resetStatus === 'idle') {
      setResetStatus('confirm')
      return
    }
    await clearActivityData()
    setResetStatus('done')
    setTimeout(() => setResetStatus('idle'), 3000)
  }

  // Apply on mount and whenever themeMode changes
  useEffect(() => {
    applyTheme(themeMode)
  }, [themeMode])

  // Also listen for OS preference changes when in system mode
  useEffect(() => {
    if (themeMode !== 'system') return
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    const handler = () => applyTheme('system')
    mq.addEventListener('change', handler)
    return () => mq.removeEventListener('change', handler)
  }, [themeMode])

  const options: { id: ThemeMode; label: string; description: string; icon: React.ReactNode }[] = [
    {
      id: 'light',
      label: 'Light',
      description: 'Always use the light theme',
      icon: <Sun size={18} />,
    },
    {
      id: 'dark',
      label: 'Dark',
      description: 'Always use the dark theme',
      icon: <Moon size={18} />,
    },
    {
      id: 'system',
      label: 'System',
      description: 'Follow your OS preference automatically',
      icon: <Monitor size={18} />,
    },
  ]

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-2xl font-semibold text-text">Settings</h2>
        <p className="text-sm text-text-muted mt-1">
          Theme, display preferences, and app configuration.
        </p>
      </div>

      {/* Profile Card */}
      <Card>
        <h3 className="text-xs font-medium uppercase tracking-wide text-text-muted mb-4 flex items-center gap-1.5">
          <User size={13} /> Profile
        </h3>
        <div className="flex items-center gap-3">
          <div className="flex-1">
            <label
              htmlFor="settings-user-name"
              className="block text-[11px] font-semibold uppercase tracking-wide text-text-muted mb-1.5"
            >
              Your name
            </label>
            <input
              id="settings-user-name"
              type="text"
              maxLength={40}
              value={nameDraft}
              onChange={(e) => setNameDraft(e.target.value)}
              onBlur={() => {
                const trimmed = nameDraft.trim()
                if (trimmed) setUserName(trimmed)
                else setNameDraft(userName) // revert if blank
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  const trimmed = nameDraft.trim()
                  if (trimmed) setUserName(trimmed)
                  ;(e.target as HTMLInputElement).blur()
                }
              }}
              placeholder="Enter your name..."
              className="w-full px-3 py-2.5 text-sm bg-bg border border-border rounded-lg text-text placeholder:text-text-muted/40 focus:outline-none focus:border-accent transition-colors"
            />
          </div>
        </div>
        <p className="text-[11px] text-text-muted mt-3">
          Used in your dashboard greeting. Press Enter or click away to save.
        </p>
      </Card>

      {/* Theme Card */}
      <Card>
        <h3 className="text-xs font-medium uppercase tracking-wide text-text-muted mb-4">
          Appearance
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {options.map((opt) => {
            const isActive = themeMode === opt.id
            return (
              <button
                key={opt.id}
                onClick={() => setThemeMode(opt.id)}
                className={`
                  flex flex-col items-center gap-3 px-4 py-5 rounded-card border text-center
                  transition-all duration-150
                  ${
                    isActive
                      ? 'border-accent bg-accent/5 text-accent'
                      : 'border-border bg-bg text-text-muted hover:border-accent/50 hover:text-text'
                  }
                `}
              >
                <span className={isActive ? 'text-accent' : 'text-text-muted'}>
                  {opt.icon}
                </span>
                <div>
                  <p className="text-sm font-semibold">{opt.label}</p>
                  <p className="text-[11px] mt-0.5 text-text-muted">{opt.description}</p>
                </div>

                {/* Active indicator dot */}
                <div
                  className={`w-2 h-2 rounded-full transition-all duration-150 ${
                    isActive ? 'bg-accent' : 'bg-border'
                  }`}
                />
              </button>
            )
          })}
        </div>

        <p className="text-[11px] text-text-muted mt-4">
          Currently: <span className="font-semibold text-text capitalize">{themeMode}</span>{' '}
          {themeMode === 'system' && `(resolved: ${getSystemPreference()})`}
        </p>
      </Card>

      {/* Category Rules Card */}
      <Card>
        <h3 className="text-xs font-medium uppercase tracking-wide text-text-muted mb-1 flex items-center gap-1.5">
          <Tag size={13} /> Category Rules
        </h3>
        <p className="text-[11px] text-text-muted mb-4">
          Map domains to Focus / Learning / Timepass. Use <code className="font-mono">*.example.com</code> to match all subdomains. First matching rule wins. Unmatched domains are logged as Uncategorized.
        </p>

        {/* Add Rule Form */}
        <form onSubmit={handleAddRule} className="flex items-center gap-2 mb-4">
          <input
            type="text"
            placeholder="github.com or *.notion.so"
            value={newPattern}
            onChange={(e) => setNewPattern(e.target.value)}
            className="flex-1 px-3 py-2 text-xs bg-bg border border-border rounded-lg text-text placeholder:text-text-muted/40 focus:outline-none focus:border-accent transition-colors"
          />
          <select
            value={newCategory}
            onChange={(e) => setNewCategory(e.target.value as ActivityCategory)}
            className="px-2.5 py-2 text-xs bg-bg border border-border rounded-lg text-text focus:outline-none focus:border-accent cursor-pointer"
          >
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
          <button
            type="submit"
            disabled={!newPattern.trim()}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium bg-accent text-white rounded-lg hover:opacity-90 transition-opacity disabled:opacity-40 disabled:cursor-not-allowed shrink-0"
          >
            <Plus size={13} /> Add
          </button>
        </form>

        {/* Rules Table */}
        {rules.length === 0 ? (
          <p className="text-xs text-text-muted italic text-center py-4">
            No rules yet — all domains will be logged as Uncategorized.
          </p>
        ) : (
          <div className="space-y-1.5">
            {rules.map((rule) => (
              <div
                key={rule.id}
                className="flex items-center gap-3 px-3 py-2 bg-bg rounded-lg border border-border"
              >
                {/* Domain pattern */}
                <span className="flex-1 text-xs font-mono text-text truncate">{rule.pattern}</span>

                {/* Category selector */}
                <select
                  value={rule.category}
                  onChange={(e) => handleCategoryChange(rule.id, e.target.value as ActivityCategory)}
                  className={`px-2 py-0.5 text-[11px] font-semibold rounded-full border cursor-pointer focus:outline-none bg-transparent transition-colors ${CATEGORY_COLORS[rule.category]}`}
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c} className="bg-surface text-text">{c}</option>
                  ))}
                </select>

                {/* Delete */}
                <button
                  onClick={() => handleDeleteRule(rule.id)}
                  className="p-1 text-text-muted hover:text-red-400 transition-colors rounded"
                  title="Remove rule"
                >
                  <Trash2 size={13} />
                </button>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Data & Privacy Card */}
      <Card>
        <h3 className="text-xs font-medium uppercase tracking-wide text-text-muted mb-1 flex items-center gap-1.5">
          <Database size={13} /> Data &amp; Privacy
        </h3>
        <p className="text-[11px] text-text-muted mb-4">
          All data is stored locally on your device via <code className="font-mono">chrome.storage.local</code> and never leaves your browser.
        </p>

        <div className="flex items-center justify-between gap-4 p-3 bg-bg rounded-lg border border-border">
          <div>
            <p className="text-sm font-medium text-text">Reset Activity Data</p>
            <p className="text-[11px] text-text-muted mt-0.5">
              Clears all tracked activity history and demo seed data. Real tracking restarts automatically.
            </p>
          </div>

          {resetStatus === 'done' ? (
            <span className="text-xs font-medium text-accent flex items-center gap-1.5 shrink-0">
              <RotateCcw size={13} /> Cleared!
            </span>
          ) : (
            <button
              id="reset-activity-data-btn"
              onClick={() => void handleReset()}
              className={`
                shrink-0 inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg
                transition-all duration-150
                ${
                  resetStatus === 'confirm'
                    ? 'bg-red-500 text-white hover:bg-red-600'
                    : 'bg-bg border border-border text-text-muted hover:border-red-400 hover:text-red-400'
                }
              `}
            >
              <RotateCcw size={13} />
              {resetStatus === 'confirm' ? 'Confirm Reset' : 'Reset Demo Data'}
            </button>
          )}
        </div>

        {resetStatus === 'confirm' && (
          <p className="text-[11px] text-red-400 mt-2">
            Click again to confirm — this will delete all activity-* records from storage.
          </p>
        )}
      </Card>

      {/* About Card */}
      <Card>
        <h3 className="text-xs font-medium uppercase tracking-wide text-text-muted mb-3">
          About Ashish OS
        </h3>
        <div className="space-y-2 text-sm text-text-muted">
          <div className="flex justify-between">
            <span>Version</span>
            <span className="font-medium text-text tabular-nums">1.0.0</span>
          </div>
          <div className="flex justify-between">
            <span>Built with</span>
            <span className="font-medium text-text">React 19 + Vite + TypeScript</span>
          </div>
          <div className="flex justify-between">
            <span>Storage</span>
            <span className="font-medium text-text">chrome.storage.local</span>
          </div>
          <div className="flex justify-between">
            <span>Repository</span>
            <a
              href="https://github.com/Ashishvishwak/Ashish-OS"
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-accent hover:underline"
            >
              github.com/Ashishvishwak/Ashish-OS
            </a>
          </div>
        </div>
      </Card>
    </div>
  )
}
