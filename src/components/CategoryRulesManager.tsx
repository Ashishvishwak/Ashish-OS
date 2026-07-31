/**
 * CategoryRulesManager.tsx
 *
 * Full CRUD UI for activity category rules, with four tabs:
 *   Focus | Learning | Timepass | Uncategorized
 *
 * Features:
 * - Numbered, ordered rule list per category (first match wins)
 * - ↑ ↓ priority reordering within and across the global rules array
 * - Inline pattern editing (click Edit → input → ✓ / ✗)
 * - Category re-assignment via styled inline select
 * - Add Rule form pre-fills category to the active tab
 * - Uncategorized tab: reads all tracked DailyActivity from storage,
 *   finds domains that don't match any rule, shows time spent + quick-assign
 * - All writes go directly to `categoryRules` in chrome.storage.local via
 *   useStorage; background.ts re-reads on every 1-min alarm tick automatically.
 */

import { useState, useEffect } from 'react'
import {
  Plus, Trash2, ChevronUp, ChevronDown,
  Check, X, ArrowRight, RefreshCw,
} from 'lucide-react'
import { useStorage } from '../storage/useStorage'
import type { CategoryRule, ActivityCategory, DailyActivity } from '../types'

// ─── Constants ───────────────────────────────────────────────────────────────

const TABS: ActivityCategory[] = ['Work', 'Focus', 'Learning', 'Timepass', 'Uncategorized']

/** Blue hex palette matching Activity.tsx */
const CAT_COLOR: Record<ActivityCategory, { hex: string; faint: string; border: string; tabActive: string }> = {
  Work: {
    hex: '#1565C0',
    faint: '#1565C014',
    border: '#1565C044',
    tabActive: 'border-[#1565C0] text-[#1565C0] bg-[#1565C0]/5',
  },
  Focus: {
    hex: '#0D47A1',
    faint: '#0D47A114',
    border: '#0D47A144',
    tabActive: 'border-[#0D47A1] text-[#0D47A1] bg-[#0D47A1]/5',
  },

  Learning: {
    hex: '#2196F3',
    faint: '#2196F314',
    border: '#2196F344',
    tabActive: 'border-[#2196F3] text-[#2196F3] bg-[#2196F3]/5',
  },
  Timepass: {
    hex: '#90CAF9',
    faint: '#90CAF918',
    border: '#90CAF944',
    tabActive: 'border-[#90CAF9] text-[#5b9bd5] bg-[#90CAF9]/10',
  },
  Uncategorized: {
    hex: '#9E9E9E',
    faint: '#9E9E9E14',
    border: '#9E9E9E44',
    tabActive: 'border-border text-text-muted bg-border/10',
  },
}

const DEFAULT_RULES: CategoryRule[] = [
  { id: 'r1', pattern: 'github.com', category: 'Focus' },
  { id: 'r2', pattern: 'stackoverflow.com', category: 'Focus' },
  { id: 'r3', pattern: '*.udemy.com', category: 'Learning' },
  { id: 'r4', pattern: 'youtube.com', category: 'Timepass' },
  { id: 'r5', pattern: 'twitter.com', category: 'Timepass' },
]

// ─── Helpers ─────────────────────────────────────────────────────────────────

function genId(): string {
  return 'r' + Date.now().toString(36) + Math.random().toString(36).slice(2, 4)
}

function fmt(mins: number): string {
  if (mins < 60) return `${mins}m`
  const h = Math.floor(mins / 60)
  const m = mins % 60
  return m === 0 ? `${h}h` : `${h}h ${m}m`
}

function matchesPattern(domain: string, pattern: string): boolean {
  const p = pattern.trim().toLowerCase()
  const d = domain.toLowerCase()
  if (p.startsWith('*.')) {
    const base = p.slice(2)
    return d === base || d.endsWith('.' + base)
  }
  return d === p
}

function firstMatchingCategory(
  domain: string,
  rules: CategoryRule[],
): ActivityCategory | null {
  for (const rule of rules) {
    if (matchesPattern(domain, rule.pattern)) return rule.category
  }
  return null
}

interface UnmatchedDomain { domain: string; minutes: number }

// ─── Component ────────────────────────────────────────────────────────────────

export default function CategoryRulesManager() {
  const [rules, setRules] = useStorage<CategoryRule[]>('categoryRules', DEFAULT_RULES)
  const [activeTab, setActiveTab] = useState<ActivityCategory>('Focus')

  // Inline edit state
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editDraft, setEditDraft] = useState('')

  // Add-rule form
  const [newPattern, setNewPattern] = useState('')

  // Uncategorized tab data
  const [unmatched, setUnmatched] = useState<UnmatchedDomain[]>([])
  const [loadingUnmatched, setLoadingUnmatched] = useState(false)

  // Keep editingId cleared when tab switches
  useEffect(() => {
    setEditingId(null)
    setNewPattern('')
  }, [activeTab])

  // Load uncategorized domains whenever that tab is active or rules change
  useEffect(() => {
    if (activeTab !== 'Uncategorized') return
    void loadUnmatched()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab, rules])

  async function loadUnmatched() {
    const ok =
      typeof chrome !== 'undefined' &&
      typeof chrome.storage !== 'undefined' &&
      typeof chrome.storage.local?.get === 'function'
    if (!ok) return

    setLoadingUnmatched(true)
    const allItems = await new Promise<Record<string, unknown>>((resolve) => {
      chrome.storage.local.get(null, resolve)
    })

    // Aggregate minutes per domain across all activity-* days
    const domainMins: Record<string, number> = {}
    for (const [key, val] of Object.entries(allItems)) {
      if (!key.startsWith('activity-')) continue
      const day = val as DailyActivity
      for (const entry of day.entries ?? []) {
        domainMins[entry.domain] = (domainMins[entry.domain] ?? 0) + entry.minutes
      }
    }

    // Keep only domains with no matching rule
    const list: UnmatchedDomain[] = Object.entries(domainMins)
      .filter(([domain]) => firstMatchingCategory(domain, rules) === null)
      .map(([domain, minutes]) => ({ domain, minutes }))
      .sort((a, b) => b.minutes - a.minutes)

    setUnmatched(list)
    setLoadingUnmatched(false)
  }

  // ── CRUD helpers ──────────────────────────────────────────────────────────

  function addRule(pattern: string, category: ActivityCategory) {
    const p = pattern.trim().toLowerCase()
    if (!p) return
    if (rules.some((r) => r.pattern.toLowerCase() === p)) return
    setRules((prev) => [...prev, { id: genId(), pattern: p, category }])
    setNewPattern('')
  }

  function deleteRule(id: string) {
    setRules((prev) => prev.filter((r) => r.id !== id))
  }

  function saveEdit(id: string) {
    const p = editDraft.trim().toLowerCase()
    if (p) setRules((prev) => prev.map((r) => (r.id === id ? { ...r, pattern: p } : r)))
    setEditingId(null)
  }

  function changeCat(id: string, cat: ActivityCategory) {
    setRules((prev) => prev.map((r) => (r.id === id ? { ...r, category: cat } : r)))
  }

  /**
   * Swap two rules in the global ordered array.
   * `aGlobal` and `bGlobal` are their indices in `rules`.
   */
  function swapGlobal(aGlobal: number, bGlobal: number) {
    setRules((prev) => {
      const next = [...prev]
        ;[next[aGlobal], next[bGlobal]] = [next[bGlobal], next[aGlobal]]
      return next
    })
  }

  /** Move a rule strictly among others of the same category (for within-tab arrows) */
  function moveUpInTab(rule: CategoryRule, tabRules: CategoryRule[]) {
    const tabIdx = tabRules.indexOf(rule)
    if (tabIdx <= 0) return
    const prevSibling = tabRules[tabIdx - 1]
    const aGlobal = rules.indexOf(rule)
    const bGlobal = rules.indexOf(prevSibling)
    if (aGlobal < 0 || bGlobal < 0) return
    swapGlobal(aGlobal, bGlobal)
  }

  function moveDownInTab(rule: CategoryRule, tabRules: CategoryRule[]) {
    const tabIdx = tabRules.indexOf(rule)
    if (tabIdx < 0 || tabIdx >= tabRules.length - 1) return
    const nextSibling = tabRules[tabIdx + 1]
    const aGlobal = rules.indexOf(rule)
    const bGlobal = rules.indexOf(nextSibling)
    if (aGlobal < 0 || bGlobal < 0) return
    swapGlobal(aGlobal, bGlobal)
  }

  function quickAssign(domain: string, category: ActivityCategory) {
    addRule(domain, category)
    setUnmatched((prev) => prev.filter((d) => d.domain !== domain))
  }

  // ── Derived data ──────────────────────────────────────────────────────────

  const tabRules = rules.filter((r) => r.category === activeTab)
  /** 1-based position of a rule in the GLOBAL ordered list */
  const globalPos = (r: CategoryRule) => rules.indexOf(r) + 1

  // ── Render ────────────────────────────────────────────────────────────────

  return (
    <div className="space-y-5">

      {/* ── Tab chips ── */}
      <div className="flex flex-wrap gap-1.5">
        {TABS.map((cat) => {
          const isActive = activeTab === cat
          const cc = CAT_COLOR[cat]
          const count = cat === 'Uncategorized'
            ? (activeTab === 'Uncategorized' ? unmatched.length : '?')
            : rules.filter((r) => r.category === cat).length
          return (
            <button
              key={cat}
              onClick={() => setActiveTab(cat)}
              className={`
                px-3 py-1.5 text-xs font-semibold rounded-full border transition-all duration-150
                ${isActive
                  ? cc.tabActive + ' border-current'
                  : 'border-border text-text-muted bg-transparent hover:border-accent/40 hover:text-text'
                }
              `}
            >
              {cat}
              <span className="ml-1.5 tabular-nums opacity-60 font-normal">{count}</span>
            </button>
          )
        })}
      </div>

      {/* ── Uncategorized tab ── */}
      {activeTab === 'Uncategorized' ? (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-[11px] text-text-muted leading-relaxed">
              Domains you've visited that don't match any rule. Click{' '}
              <span style={{ color: CAT_COLOR.Work.hex }} className="font-semibold">W</span>
              {' / '}
              <span style={{ color: CAT_COLOR.Focus.hex }} className="font-semibold">F</span>
              {' / '}
              <span style={{ color: CAT_COLOR.Learning.hex }} className="font-semibold">L</span>
              {' / '}
              <span style={{ color: CAT_COLOR.Timepass.hex }} className="font-semibold">T</span>
              {' '}to instantly create a rule.
            </p>
            <button
              onClick={() => void loadUnmatched()}
              className="p-1 text-text-muted hover:text-text transition-colors rounded"
              title="Refresh"
            >
              <RefreshCw size={13} className={loadingUnmatched ? 'animate-spin' : ''} />
            </button>
          </div>

          {loadingUnmatched ? (
            <div className="space-y-2">
              {[...Array(4)].map((_, i) => (
                <div key={i} className="h-9 bg-border/30 rounded-lg animate-pulse" />
              ))}
            </div>
          ) : unmatched.length === 0 ? (
            <p className="text-xs text-text-muted italic text-center py-6">
              🎉 All tracked domains are categorized.
            </p>
          ) : (
            <div className="space-y-1.5 max-h-72 overflow-y-auto pr-0.5">
              {unmatched.map(({ domain, minutes }) => (
                <div
                  key={domain}
                  className="flex items-center gap-2 px-3 py-2.5 bg-bg rounded-lg border border-border"
                >
                  {/* Dot */}
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: CAT_COLOR.Uncategorized.hex }}
                  />

                  {/* Domain */}
                  <span className="flex-1 text-xs font-mono text-text truncate min-w-0">
                    {domain}
                  </span>

                  {/* Time */}
                  <span className="text-[10px] tabular-nums text-text-muted shrink-0">
                    {fmt(minutes)}
                  </span>

                  {/* Quick-assign buttons */}
                  <div className="flex items-center gap-1 shrink-0">
                    {(['Work', 'Focus', 'Learning', 'Timepass'] as ActivityCategory[]).map((cat) => (
                      <button
                        key={cat}
                        onClick={() => quickAssign(domain, cat)}
                        title={`Assign to ${cat}`}
                        className="flex items-center gap-0.5 px-1.5 py-0.5 text-[10px] font-semibold rounded border transition-all duration-150 hover:opacity-80 active:scale-95"
                        style={{
                          color: CAT_COLOR[cat].hex,
                          borderColor: CAT_COLOR[cat].border,
                          backgroundColor: CAT_COLOR[cat].faint,
                        }}
                      >
                        {cat[0]}
                        <ArrowRight size={9} />
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Manual add form for Uncategorized tab */}
          <div className="pt-2 border-t border-border">
            <p className="text-[11px] text-text-muted mb-2">Add rule manually:</p>
            <form
              onSubmit={(e) => {
                e.preventDefault()
                addRule(newPattern, 'Focus')
                setNewPattern('')
              }}
              className="flex items-center gap-2"
            >
              <input
                type="text"
                placeholder="domain.com or *.example.com"
                value={newPattern}
                onChange={(e) => setNewPattern(e.target.value)}
                className="flex-1 px-3 py-2 text-xs bg-bg border border-border rounded-lg text-text placeholder:text-text-muted/40 focus:outline-none focus:border-accent transition-colors"
              />
              <button
                type="submit"
                disabled={!newPattern.trim()}
                className="inline-flex items-center gap-1 px-3 py-2 text-xs font-medium bg-accent text-white rounded-lg hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed shrink-0 transition-opacity"
              >
                <Plus size={12} /> Add
              </button>
            </form>
          </div>
        </div>
      ) : (
        /* ── Focus / Learning / Timepass tabs ── */
        <div className="space-y-3">

          {/* Priority hint */}
          <p className="text-[11px] text-text-muted">
            Rules are matched <strong>top-to-bottom</strong> — rule #1 wins. Use ↑↓ to set priority.
            Use <code className="font-mono bg-border/30 px-1 rounded">*.example.com</code> to match all subdomains.
          </p>

          {/* Rule list */}
          {tabRules.length === 0 ? (
            <p className="text-xs text-text-muted italic text-center py-4">
              No {activeTab} rules yet — add one below.
            </p>
          ) : (
            <div className="space-y-1.5">
              {tabRules.map((rule, tabIdx) => {
                const isEditing = editingId === rule.id
                const cc = CAT_COLOR[rule.category as ActivityCategory]

                return (
                  <div
                    key={rule.id}
                    className="flex items-center gap-2 px-3 py-2 bg-bg rounded-lg border border-border group transition-colors hover:border-border"
                  >
                    {/* Global order badge */}
                    <span className="text-[10px] tabular-nums text-text-muted w-6 text-right shrink-0 select-none">
                      #{globalPos(rule)}
                    </span>

                    {/* ↑ ↓ within this tab's order */}
                    <div className="flex flex-col shrink-0">
                      <button
                        onClick={() => moveUpInTab(rule, tabRules)}
                        disabled={tabIdx === 0}
                        className="p-0.5 text-text-muted hover:text-text disabled:opacity-20 transition-colors leading-none"
                        title="Move up"
                      >
                        <ChevronUp size={11} />
                      </button>
                      <button
                        onClick={() => moveDownInTab(rule, tabRules)}
                        disabled={tabIdx === tabRules.length - 1}
                        className="p-0.5 text-text-muted hover:text-text disabled:opacity-20 transition-colors leading-none"
                        title="Move down"
                      >
                        <ChevronDown size={11} />
                      </button>
                    </div>

                    {/* Colour dot */}
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: cc.hex }}
                    />

                    {/* Pattern — editable inline */}
                    {isEditing ? (
                      <input
                        autoFocus
                        type="text"
                        value={editDraft}
                        onChange={(e) => setEditDraft(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') saveEdit(rule.id)
                          if (e.key === 'Escape') setEditingId(null)
                        }}
                        className="flex-1 min-w-0 px-2 py-0.5 text-xs bg-surface border border-accent rounded font-mono text-text focus:outline-none"
                      />
                    ) : (
                      <span className="flex-1 min-w-0 text-xs font-mono text-text truncate">
                        {rule.pattern}
                      </span>
                    )}

                    {/* Category change — styled select */}
                    {!isEditing && (
                      <select
                        value={rule.category}
                        onChange={(e) => changeCat(rule.id, e.target.value as ActivityCategory)}
                        className="px-1.5 py-0.5 text-[10px] font-semibold rounded-full border cursor-pointer focus:outline-none transition-colors shrink-0"
                        style={{
                          color: CAT_COLOR[rule.category as ActivityCategory].hex,
                          borderColor: CAT_COLOR[rule.category as ActivityCategory].border,
                          backgroundColor: CAT_COLOR[rule.category as ActivityCategory].faint,
                        }}
                      >
                        {(['Work', 'Focus', 'Learning', 'Timepass'] as ActivityCategory[]).map((c) => (
                          <option key={c} value={c} className="bg-surface text-text">
                            {c}
                          </option>
                        ))}
                      </select>
                    )}

                    {/* Edit / Save / Cancel / Delete */}
                    {isEditing ? (
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          onClick={() => saveEdit(rule.id)}
                          className="p-1 text-accent hover:text-accent/70 transition-colors rounded"
                          title="Save"
                        >
                          <Check size={13} />
                        </button>
                        <button
                          onClick={() => setEditingId(null)}
                          className="p-1 text-text-muted hover:text-text transition-colors rounded"
                          title="Cancel"
                        >
                          <X size={13} />
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center gap-1 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button
                          onClick={() => { setEditingId(rule.id); setEditDraft(rule.pattern) }}
                          className="px-1.5 py-0.5 text-[10px] text-text-muted border border-border rounded hover:border-accent hover:text-accent transition-colors"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => deleteRule(rule.id)}
                          className="p-1 text-text-muted hover:text-red-400 transition-colors rounded"
                          title="Delete rule"
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          )}

          {/* Add rule form — pre-filled to this tab's category */}
          <form
            onSubmit={(e) => {
              e.preventDefault()
              addRule(newPattern, activeTab as ActivityCategory)
            }}
            className="flex items-center gap-2 pt-2 border-t border-border"
          >
            <input
              type="text"
              placeholder={`domain.com or *.domain.com → ${activeTab}`}
              value={newPattern}
              onChange={(e) => setNewPattern(e.target.value)}
              className="flex-1 px-3 py-2 text-xs bg-bg border border-border rounded-lg text-text placeholder:text-text-muted/40 focus:outline-none focus:border-accent transition-colors"
            />
            <button
              type="submit"
              disabled={!newPattern.trim()}
              className="inline-flex items-center gap-1 px-3 py-2 text-xs font-semibold rounded-lg text-white hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed shrink-0 transition-opacity"
              style={{ backgroundColor: CAT_COLOR[activeTab as ActivityCategory].hex }}
            >
              <Plus size={12} /> {activeTab}
            </button>
          </form>
        </div>
      )}
    </div>
  )
}
