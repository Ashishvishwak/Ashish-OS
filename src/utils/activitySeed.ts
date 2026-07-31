/**
 * activitySeed.ts
 *
 * Seeds 7 days of demo DailyActivity records exactly ONCE for a brand-new
 * user — controlled by a single `hasSeededDemoActivity` flag in storage.
 *
 * Seeding only happens when:
 *   1. hasSeededDemoActivity === false (never seeded before), AND
 *   2. Storage has zero real activity-* keys (genuinely empty state)
 *
 * Once seeded, the flag is set to true immediately and never seeds again —
 * even if the user later clears data via the Settings reset button.
 *
 * clearActivityData() wipes all activity-* keys AND resets the flag,
 * so clicking "Clear Demo Data" in Settings returns to a truly empty state
 * with no auto-reseed.
 */

import type { DailyActivity, ActivityEntry, ActivityCategory } from '../types'

// ─── Seed data templates ──────────────────────────────────────────────────────

interface SeedEntry {
  domain: string
  category: ActivityCategory
  /** base minutes; actual value is jittered ±30% per day deterministically */
  baseMinutes: number
}

/**
 * Realistic domain mix for demo purposes:
 *  - Focus:         ~220 min / day  (github, localhost, linear, notion)
 *  - Learning:      ~70  min / day  (docs, udemy, react.dev)
 *  - Timepass:      ~95  min / day  (youtube, twitter, reddit, instagram)
 *  - Uncategorized: ~33  min / day  (HN, translate, gmail)
 */
const SEED_ENTRIES: SeedEntry[] = [
  // Work
  { domain: 'jira.atlassian.net',     category: 'Work',          baseMinutes: 60 },
  { domain: 'slack.com',              category: 'Work',          baseMinutes: 45 },

  // Focus
  { domain: 'github.com',             category: 'Focus',         baseMinutes: 85 },
  { domain: 'localhost',               category: 'Focus',         baseMinutes: 70 },
  { domain: 'linear.app',              category: 'Focus',         baseMinutes: 35 },
  { domain: 'notion.so',               category: 'Focus',         baseMinutes: 30 },

  // Learning
  { domain: 'developer.mozilla.org',   category: 'Learning',      baseMinutes: 30 },
  { domain: 'udemy.com',               category: 'Learning',      baseMinutes: 25 },
  { domain: 'react.dev',               category: 'Learning',      baseMinutes: 15 },

  // Timepass
  { domain: 'youtube.com',             category: 'Timepass',      baseMinutes: 45 },
  { domain: 'twitter.com',             category: 'Timepass',      baseMinutes: 25 },
  { domain: 'reddit.com',              category: 'Timepass',      baseMinutes: 15 },
  { domain: 'instagram.com',           category: 'Timepass',      baseMinutes: 10 },

  // Uncategorized
  { domain: 'news.ycombinator.com',    category: 'Uncategorized', baseMinutes: 15 },
  { domain: 'translate.google.com',    category: 'Uncategorized', baseMinutes: 8  },
  { domain: 'mail.google.com',         category: 'Uncategorized', baseMinutes: 10 },
]

const SEED_FLAG_KEY = 'hasSeededDemoActivity'

// ─── Helpers ──────────────────────────────────────────────────────────────────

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
 * Deterministic jitter: same (dayIndex, domainIndex) pair always returns the
 * same multiplier, so bars never jump on re-render.
 * Returns a value in [0.70, 1.30].
 */
function jitter(dayIndex: number, domainIndex: number): number {
  const raw = Math.sin(dayIndex * 17 + domainIndex * 31) * 0.5 + 0.5
  return 0.70 + raw * 0.60
}

function buildDayActivity(dateKey: string, dayIndex: number): DailyActivity {
  const entries: ActivityEntry[] = SEED_ENTRIES.map((tmpl, di) => ({
    domain: tmpl.domain,
    minutes: Math.max(1, Math.round(tmpl.baseMinutes * jitter(dayIndex, di))),
    category: tmpl.category,
  }))
  return { date: dateKey, entries }
}

function isChromeStorageAvailable(): boolean {
  return (
    typeof chrome !== 'undefined' &&
    typeof chrome.storage !== 'undefined' &&
    typeof chrome.storage.local?.get === 'function'
  )
}

function storageGet(keys: string[]): Promise<Record<string, unknown>> {
  return new Promise((resolve) => {
    chrome.storage.local.get(keys, (result) => resolve(result))
  })
}

function storageGetAll(): Promise<Record<string, unknown>> {
  return new Promise((resolve) => {
    chrome.storage.local.get(null, (result) => resolve(result))
  })
}

function storageSet(items: Record<string, unknown>): Promise<void> {
  return new Promise((resolve) => {
    chrome.storage.local.set(items, resolve)
  })
}

function storageRemove(keys: string[]): Promise<void> {
  return new Promise((resolve) => {
    chrome.storage.local.remove(keys, resolve)
  })
}

// ─── Public API ───────────────────────────────────────────────────────────────

/**
 * Seeds 7 days of demo activity data EXACTLY ONCE for a brand-new user.
 *
 * Conditions that must BOTH be true before seeding:
 *   1. hasSeededDemoActivity flag is absent/false in storage
 *   2. No activity-* keys exist in storage (storage is genuinely empty)
 *
 * After seeding, hasSeededDemoActivity is immediately set to true.
 * Subsequent calls are no-ops even if data is later cleared.
 */
export async function seedDemoActivity(): Promise<void> {
  if (!isChromeStorageAvailable()) return

  // Check the once-ever flag first — cheapest gate
  const flagResult = await storageGet([SEED_FLAG_KEY])
  if (flagResult[SEED_FLAG_KEY] === true) return  // already seeded before → never again

  // Second gate: verify storage is genuinely empty (no real days logged yet)
  const allItems = await storageGetAll()
  const hasRealData = Object.keys(allItems).some((k) => k.startsWith('activity-'))
  if (hasRealData) {
    // Real tracking has already started — set the flag so we never try again
    await storageSet({ [SEED_FLAG_KEY]: true })
    return
  }

  // Both gates passed → seed all 7 days
  const dayKeys = lastNDayKeys(7)
  const toWrite: Record<string, DailyActivity> = {}
  dayKeys.forEach((dk, idx) => {
    toWrite[`activity-${dk}`] = buildDayActivity(dk, idx)
  })

  // Set the flag atomically with the data so the next call is always a no-op
  await storageSet({ ...toWrite, [SEED_FLAG_KEY]: true })

  console.log('[AshishOS Seed] Demo data seeded for', dayKeys.length, 'days')
}

/**
 * Wipes all activity-* keys AND resets hasSeededDemoActivity to false.
 *
 * After calling this, seedDemoActivity() will NOT auto-reseed — the user is
 * in a genuinely clean state. They can navigate away and back to Activity,
 * and no seed will appear because the flag is false but storage is also empty,
 * and we only seed when BOTH conditions are true simultaneously.
 *
 * Wait — actually the contract is: seed only when flag=false AND storage empty.
 * After clear, flag=false AND storage empty → seed WOULD fire again on next
 * Activity mount. To prevent that, clearActivityData sets the flag to true
 * so the user explicitly starts fresh with NO demo data.
 */
export async function clearActivityData(): Promise<void> {
  if (!isChromeStorageAvailable()) return

  const allItems = await storageGetAll()
  const activityKeys = Object.keys(allItems).filter((k) => k.startsWith('activity-'))

  if (activityKeys.length > 0) {
    await storageRemove(activityKeys)
  }

  // Set flag=true so seed never auto-fires again after a manual clear.
  // The user has explicitly chosen a fresh/empty state — respect that.
  await storageSet({ [SEED_FLAG_KEY]: true })

  console.log('[AshishOS Seed] Activity data cleared. Auto-seed permanently disabled.')
}

/**
 * Fully resets everything — clears activity data AND the seed flag.
 * Use this ONLY from a "Factory Reset" / "Show Demo Again" flow,
 * NOT from the normal "Clear Demo Data" button.
 */
export async function resetToFactoryState(): Promise<void> {
  if (!isChromeStorageAvailable()) return

  const allItems = await storageGetAll()
  const keysToRemove = Object.keys(allItems).filter(
    (k) => k.startsWith('activity-') || k === SEED_FLAG_KEY
  )
  if (keysToRemove.length > 0) {
    await storageRemove(keysToRemove)
  }
  console.log('[AshishOS Seed] Factory reset — seed flag cleared, activity wiped.')
}
