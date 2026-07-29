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
 *
 * DEBUGGING: open chrome://extensions → Ashish OS → "Service worker" link
 * to see all console output from this file.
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

const TAG = '[AshishOS BG]'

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
 *   1. Exact match:      "github.com"  matches "github.com"
 *   2. Suffix wildcard:  "*.notion.so" matches "api.notion.so" and "notion.so"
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
        const base = pattern.slice(2)
        if (host === base || host.endsWith('.' + base)) {
          return rule.category
        }
      } else {
        if (host === pattern) {
          return rule.category
        }
      }
    }
  } catch (err) {
    console.error(TAG, 'resolveCategory error:', err)
  }

  return 'Uncategorized'
}

/**
 * Update currentDomain from the active tab.
 */
async function refreshCurrentDomain(): Promise<void> {
  if (!chromeFocused) {
    if (currentDomain !== null) {
      console.log(TAG, 'Chrome lost focus — pausing tracking')
    }
    currentDomain = null
    return
  }
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true })
    const domain = tab ? domainFromUrl(tab.url) : null
    if (domain !== currentDomain) {
      console.log(TAG, `Active domain changed: "${currentDomain}" → "${domain}"`)
    }
    currentDomain = domain
  } catch (err) {
    console.error(TAG, 'refreshCurrentDomain error:', err)
    currentDomain = null
  }
}

/**
 * Add 1 minute to today's DailyActivity for `domain`.
 * Reads existing record, updates or appends the entry, then writes back.
 * NOTE: demo-seeded entries for this domain will be updated in-place —
 * real tracking always writes on top of seed data.
 */
async function accumulateMinute(domain: string): Promise<void> {
  const category = await resolveCategory(domain)
  const dateKey = todayKey()
  const storageKey = `activity-${dateKey}`

  const result = await chrome.storage.local.get(storageKey)
  const existing: DailyActivity = result[storageKey] ?? { date: dateKey, entries: [] }

  const entryIndex = existing.entries.findIndex((e) => e.domain === domain)
  if (entryIndex >= 0) {
    existing.entries[entryIndex].minutes += 1
    existing.entries[entryIndex].category = category  // refresh in case rule changed
  } else {
    existing.entries.push({ domain, minutes: 1, category })
  }

  await chrome.storage.local.set({ [storageKey]: existing })

  // ── Diagnostic log — visible in chrome://extensions SW console ──
  const totalForDomain = existing.entries.find((e) => e.domain === domain)?.minutes ?? 1
  console.log(
    TAG,
    `✅ +1 min → ${domain} (${category}) | today total: ${totalForDomain} min | key: ${storageKey}`
  )
}

// ─── Alarm tick ───────────────────────────────────────────────────────────────

const ALARM_NAME = 'ashish-os-activity-tick'

chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name !== ALARM_NAME) return

  console.log(
    TAG,
    `⏰ Alarm fired | domain: "${currentDomain}" | focused: ${chromeFocused}`
  )

  if (currentDomain && chromeFocused) {
    accumulateMinute(currentDomain).catch((err) =>
      console.error(TAG, 'accumulateMinute error:', err)
    )
  } else {
    console.log(TAG, 'Skipping tick — no domain tracked or Chrome unfocused')
  }
})

// ─── Tab / Window event listeners ────────────────────────────────────────────

chrome.tabs.onActivated.addListener(() => {
  refreshCurrentDomain().catch((err) =>
    console.error(TAG, 'onActivated error:', err)
  )
})

chrome.tabs.onUpdated.addListener((_tabId, changeInfo, tab) => {
  if (changeInfo.status === 'complete' && tab.active) {
    const domain = domainFromUrl(tab.url)
    if (domain !== currentDomain) {
      console.log(TAG, `Tab navigated: "${currentDomain}" → "${domain}"`)
    }
    currentDomain = domain
  }
})

chrome.windows.onFocusChanged.addListener((windowId) => {
  const hadFocus = chromeFocused
  chromeFocused = windowId !== chrome.windows.WINDOW_ID_NONE
  if (hadFocus !== chromeFocused) {
    console.log(TAG, `Window focus: ${chromeFocused ? 'gained' : 'lost'}`)
  }
  refreshCurrentDomain().catch((err) =>
    console.error(TAG, 'onFocusChanged error:', err)
  )
})

// ─── Startup ──────────────────────────────────────────────────────────────────

chrome.runtime.onInstalled.addListener((details) => {
  console.log(TAG, `onInstalled (reason: ${details.reason}) — creating alarm`)
  chrome.alarms.create(ALARM_NAME, { periodInMinutes: 1 })
})

// Also ensure alarm exists on every SW startup (SW can restart without onInstalled)
chrome.alarms.getAll((alarms) => {
  const exists = alarms.some((a) => a.name === ALARM_NAME)
  console.log(TAG, `SW startup | alarm exists: ${exists} | known alarms: [${alarms.map((a) => a.name).join(', ')}]`)
  if (!exists) {
    console.log(TAG, 'Alarm missing — creating now')
    chrome.alarms.create(ALARM_NAME, { periodInMinutes: 1 })
  }
})

console.log(TAG, '🚀 Service worker started — seeding initial domain state')
refreshCurrentDomain().catch((err) =>
  console.error(TAG, 'Initial refreshCurrentDomain error:', err)
)
