/**
 * Ashish OS — Background Service Worker (MV3)
 *
 * Responsibilities:
 *  - Track which domain the user is on right now (activeTab + window focus).
 *  - Every 1 minute (via chrome.alarms) add 1 minute to that domain's tally
 *    in chrome.storage.local, keyed by today's ISO date.
 *  - Pause accumulation when Chrome is not focused (WINDOW_ID_NONE).
 *  - Resolve a category (Focus / Learning / Timepass / Uncategorized) for each
 *    domain by reading the user's CategoryRules from chrome.storage.local.
 *
 * Storage schema:
 *   Key: `activity-YYYY-MM-DD`   → DailyActivity
 *   Key: `categoryRules`         → CategoryRule[]
 *
 * Types are re-declared inline so this file has zero React/Vite imports.
 */

// ─── Local type declarations (mirrors src/types.ts) ──────────────────────────

type ActivityCategory = 'Focus' | 'Learning' | 'Timepass' | 'Uncategorized'

interface CategoryRule {
  id: string
  pattern: string       // e.g. "github.com" or "*.udemy.com"
  category: ActivityCategory
}

interface ActivityEntry {
  domain: string
  minutes: number
  category: ActivityCategory
}

interface DailyActivity {
  date: string
  entries: ActivityEntry[]
}

// ─── State ────────────────────────────────────────────────────────────────────

/** The hostname currently being tracked, or null when paused. */
let currentDomain: string | null = null

/** Whether Chrome's main window has focus right now. */
let chromeFocused = true

// ─── Helpers ─────────────────────────────────────────────────────────────────

/** Returns today's date as YYYY-MM-DD in local time. */
function todayKey(): string {
  const d = new Date()
  const yyyy = d.getFullYear()
  const mm = String(d.getMonth() + 1).padStart(2, '0')
  const dd = String(d.getDate()).padStart(2, '0')
  return `${yyyy}-${mm}-${dd}`
}

/** Extract the hostname from a URL string; returns null for chrome:// etc. */
function domainFromUrl(url: string | undefined): string | null {
  if (!url) return null
  try {
    const { hostname, protocol } = new URL(url)
    if (protocol === 'chrome:' || protocol === 'chrome-extension:' || !hostname) return null
    return hostname.replace(/^www\./, '')
  } catch {
    return null
  }
}

/**
 * Resolve a domain against the stored CategoryRules.
 * Matching priority (first match wins):
 *   1. Exact match:   "github.com"  matches "github.com"
 *   2. Suffix wildcard: "*.notion.so" matches "api.notion.so" and "notion.so"
 * Falls back to 'Uncategorized' if no rule matches.
 */
async function resolveCategory(domain: string): Promise<ActivityCategory> {
  try {
    const result = await chrome.storage.local.get('categoryRules')
    const rules: CategoryRule[] = result['categoryRules'] ?? []

    for (const rule of rules) {
      const pattern = rule.pattern.trim().toLowerCase()
      const host = domain.toLowerCase()

      if (pattern.startsWith('*.')) {
        // Wildcard: *.example.com matches example.com and sub.example.com
        const base = pattern.slice(2)
        if (host === base || host.endsWith('.' + base)) {
          return rule.category
        }
      } else {
        // Exact match
        if (host === pattern) {
          return rule.category
        }
      }
    }
  } catch {
    // Storage unavailable — fall through to Uncategorized
  }

  return 'Uncategorized'
}

/**
 * Update currentDomain from the active tab.
 */
async function refreshCurrentDomain(): Promise<void> {
  if (!chromeFocused) {
    currentDomain = null
    return
  }
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true })
    currentDomain = tab ? domainFromUrl(tab.url) : null
  } catch {
    currentDomain = null
  }
}

/**
 * Add 1 minute to today's DailyActivity for `domain`, with category resolved
 * from the user's rules. If the domain already has an entry, update its minutes
 * AND its category (in case the user changed a rule since last tick).
 */
async function accumulateMinute(domain: string): Promise<void> {
  const category = await resolveCategory(domain)
  const key = `activity-${todayKey()}`

  const result = await chrome.storage.local.get(key)
  const existing: DailyActivity = result[key] ?? { date: todayKey(), entries: [] }

  const entryIndex = existing.entries.findIndex((e) => e.domain === domain)
  if (entryIndex >= 0) {
    existing.entries[entryIndex].minutes += 1
    existing.entries[entryIndex].category = category  // refresh in case rule changed
  } else {
    existing.entries.push({ domain, minutes: 1, category })
  }

  await chrome.storage.local.set({ [key]: existing })
}

// ─── Alarm tick ───────────────────────────────────────────────────────────────

const ALARM_NAME = 'ashish-os-activity-tick'

chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name !== ALARM_NAME) return
  if (currentDomain && chromeFocused) {
    accumulateMinute(currentDomain).catch(console.error)
  }
})

// ─── Tab / Window event listeners ────────────────────────────────────────────

chrome.tabs.onActivated.addListener(() => {
  refreshCurrentDomain().catch(console.error)
})

chrome.tabs.onUpdated.addListener((_tabId, changeInfo, tab) => {
  if (changeInfo.status === 'complete' && tab.active) {
    currentDomain = domainFromUrl(tab.url)
  }
})

chrome.windows.onFocusChanged.addListener((windowId) => {
  chromeFocused = windowId !== chrome.windows.WINDOW_ID_NONE
  refreshCurrentDomain().catch(console.error)
})

// ─── Startup ──────────────────────────────────────────────────────────────────

chrome.runtime.onInstalled.addListener(() => {
  chrome.alarms.create(ALARM_NAME, { periodInMinutes: 1 })
})

chrome.alarms.get(ALARM_NAME, (alarm) => {
  if (!alarm) {
    chrome.alarms.create(ALARM_NAME, { periodInMinutes: 1 })
  }
})

refreshCurrentDomain().catch(console.error)
