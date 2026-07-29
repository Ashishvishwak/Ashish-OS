/**
 * activitySeed.ts
 *
 * Generates 7 days of realistic demo DailyActivity records and writes
 * them to chrome.storage.local ONLY for days that have no existing record.
 * This means real tracked data is never overwritten.
 *
 * Call seedDemoActivity() once on Activity section mount.
 * Call clearActivityData() from Settings to wipe all activity-* keys.
 */

import type { DailyActivity, ActivityEntry, ActivityCategory } from '../types'

// ─── Seed data templates ──────────────────────────────────────────────────────

interface SeedEntry {
  domain: string
  category: ActivityCategory
  /** base minutes; actual value is jittered ±20% per day */
  baseMinutes: number
}

/**
 * Realistic domain mix:
 *  - Focus:         ~220 min / day  (github, localhost, linear, notion)
 *  - Learning:      ~70  min / day  (docs, udemy, youtube/learn)
 *  - Timepass:      ~90  min / day  (youtube, twitter, reddit, instagram)
 *  - Uncategorized: ~30  min / day  (random long-tail)
 */
const SEED_ENTRIES: SeedEntry[] = [
  // Focus
  { domain: 'github.com',         category: 'Focus',         baseMinutes: 85 },
  { domain: 'localhost',           category: 'Focus',         baseMinutes: 70 },
  { domain: 'linear.app',          category: 'Focus',         baseMinutes: 35 },
  { domain: 'notion.so',           category: 'Focus',         baseMinutes: 30 },

  // Learning
  { domain: 'developer.mozilla.org', category: 'Learning',   baseMinutes: 30 },
  { domain: 'udemy.com',           category: 'Learning',      baseMinutes: 25 },
  { domain: 'react.dev',           category: 'Learning',      baseMinutes: 15 },

  // Timepass
  { domain: 'youtube.com',         category: 'Timepass',      baseMinutes: 45 },
  { domain: 'twitter.com',         category: 'Timepass',      baseMinutes: 25 },
  { domain: 'reddit.com',          category: 'Timepass',      baseMinutes: 15 },
  { domain: 'instagram.com',       category: 'Timepass',      baseMinutes: 10 },

  // Uncategorized
  { domain: 'news.ycombinator.com', category: 'Uncategorized', baseMinutes: 15 },
  { domain: 'translate.google.com', category: 'Uncategorized', baseMinutes: 8 },
  { domain: 'mail.google.com',      category: 'Uncategorized', baseMinutes: 10 },
]

// ─── Helpers ──────────────────────────────────────────────────────────────────

/** Returns today and the previous (n-1) days as YYYY-MM-DD strings, oldest first. */
function lastNDayKeys(n: number): string[] {
  const keys: string[] = []
  const now = new Date()
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(now)
    d.setDate(d.getDate() - i)
    const yyyy = d.getFullYear()
    const mm = String(d.getMonth() + 1).padStart(2, '0')
    const dd = String(d.getDate()).padStart(2, '0')
    keys.push(`${yyyy}-${mm}-${dd}`)
  }
  return keys
}

/**
 * Deterministic jitter based on (dayIndex, domainIndex) — same seed produces
 * the same numbers every run, so the bars don't jump on refresh.
 * Returns a value in [0.7, 1.3] range.
 */
function jitter(dayIndex: number, domainIndex: number): number {
  // Simple pseudo-random: combine indices with primes, reduce to [0,1]
  const raw = Math.sin(dayIndex * 17 + domainIndex * 31) * 0.5 + 0.5
  return 0.70 + raw * 0.60
}

/** Build one DailyActivity for a given date key. */
function buildDayActivity(dateKey: string, dayIndex: number): DailyActivity {
  const entries: ActivityEntry[] = SEED_ENTRIES.map((tmpl, di) => {
    const minutes = Math.max(1, Math.round(tmpl.baseMinutes * jitter(dayIndex, di)))
    return {
      domain: tmpl.domain,
      minutes,
      category: tmpl.category,
    }
  })

  return { date: dateKey, entries }
}

// ─── Public API ───────────────────────────────────────────────────────────────

/**
 * Seeds 7 days of demo activity data.
 * Only writes to days that have no existing record in storage.
 * Safe to call multiple times — real data is never overwritten.
 */
export async function seedDemoActivity(): Promise<void> {
  const isChromeAvailable =
    typeof chrome !== 'undefined' &&
    typeof chrome.storage !== 'undefined' &&
    typeof chrome.storage.local?.get === 'function'

  if (!isChromeAvailable) return

  const dayKeys = lastNDayKeys(7)
  const storageKeys = dayKeys.map((k) => `activity-${k}`)

  // Read existing records
  const existing = await new Promise<Record<string, unknown>>((resolve) => {
    chrome.storage.local.get(storageKeys, (result) => resolve(result))
  })

  // Build writes only for absent days
  const toWrite: Record<string, DailyActivity> = {}
  dayKeys.forEach((dk, idx) => {
    const storageKey = `activity-${dk}`
    if (!existing[storageKey]) {
      toWrite[storageKey] = buildDayActivity(dk, idx)
    }
  })

  if (Object.keys(toWrite).length === 0) return // nothing to seed

  await new Promise<void>((resolve) => {
    chrome.storage.local.set(toWrite, resolve)
  })
}

/**
 * Removes all activity-* keys from storage.
 * Called by the "Reset Demo Data" button in Settings.
 */
export async function clearActivityData(): Promise<void> {
  const isChromeAvailable =
    typeof chrome !== 'undefined' &&
    typeof chrome.storage !== 'undefined' &&
    typeof chrome.storage.local?.get === 'function'

  if (!isChromeAvailable) return

  // Get all keys, filter for activity-*
  const allKeys = await new Promise<string[]>((resolve) => {
    chrome.storage.local.get(null, (items) => resolve(Object.keys(items)))
  })

  const activityKeys = allKeys.filter((k) => k.startsWith('activity-'))
  if (activityKeys.length === 0) return

  await new Promise<void>((resolve) => {
    chrome.storage.local.remove(activityKeys, resolve)
  })
}
