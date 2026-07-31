/**
 * Ashish OS — Background Service Worker (MV3)
 *
 * Responsibilities:
 *  - Track which domain the user is on right now (activeTab + window focus).
 *  - Every 1 minute (via chrome.alarms) add 1 minute to that domain's tally
 *    in chrome.storage.local, keyed by today's ISO date.
 *  - Dynamically query active tab & window focus state on every tick to ensure
 *    MV3 Service Worker state loss across idle sleeps does NOT cause lost tracking.
 *  - Resolve a category (Focus / Learning / Timepass / Uncategorized) for each
 *    domain by reading user CategoryRules from chrome.storage.local.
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

type ActivityCategory = 'Work' | 'Focus' | 'Learning' | 'Timepass' | 'Uncategorized'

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

// ─── State & Log Helpers ──────────────────────────────────────────────────────

const ALARM_NAME = 'ashish-os-activity-tick'

/** Cached last domain for change detection logging */
let currentDomain: string | null = null

function getLogTag(): string {
  const now = new Date()
  const timeStr = now.toTimeString().split(' ')[0]
  return `[AshishOS BG ${timeStr}]`
}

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
 * Resolve a domain against stored CategoryRules.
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
    console.error(getLogTag(), 'resolveCategory error:', err)
  }

  return 'Uncategorized'
}

/**
 * Add 1 minute to today's DailyActivity for `domain`.
 * Reads existing record, updates or appends the entry, then writes back.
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
    existing.entries[entryIndex].category = category // refresh in case rule changed
  } else {
    existing.entries.push({ domain, minutes: 1, category })
  }

  await chrome.storage.local.set({ [storageKey]: existing })

  const totalForDomain = existing.entries.find((e) => e.domain === domain)?.minutes ?? 1
  console.log(
    getLogTag(),
    `✅ +1 min → ${domain} (${category}) | today total: ${totalForDomain} min | key: ${storageKey}`
  )
}

/**
 * Queries Chrome's current focused window and active tab dynamically.
 * Returns domain string if Chrome has focus and active tab is valid; otherwise null.
 */
async function getActiveFocusedDomain(): Promise<string | null> {
  try {
    // 1. Check if Chrome window is focused
    const lastFocusedWin = await chrome.windows.getLastFocused({ populate: false })
    if (!lastFocusedWin || !lastFocusedWin.focused || lastFocusedWin.id === chrome.windows.WINDOW_ID_NONE) {
      return null
    }

    // 2. Query active tab in focused window
    const [activeTab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true })
    if (!activeTab || !activeTab.url) return null

    return domainFromUrl(activeTab.url)
  } catch (err) {
    console.error(getLogTag(), 'getActiveFocusedDomain error:', err)
    return null
  }
}

// ─── Alarm Tick (Top-level Listener) ─────────────────────────────────────────

chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name !== ALARM_NAME) return

  const tag = getLogTag()

  getActiveFocusedDomain()
    .then((domain) => {
      if (domain) {
        console.log(tag, `⏰ Alarm tick fired | Active domain: "${domain}"`)
        currentDomain = domain
        return accumulateMinute(domain)
      } else {
        console.log(tag, `⏰ Alarm tick fired | Paused (Chrome not focused or non-web tab)`)
        currentDomain = null
      }
    })
    .catch((err) => console.error(tag, 'Alarm processing error:', err))
})

// ─── Tab & Window Listeners (Top-level) ───────────────────────────────────────

chrome.tabs.onActivated.addListener(() => {
  getActiveFocusedDomain().then((domain) => {
    if (domain !== currentDomain) {
      console.log(getLogTag(), `Tab switched: "${currentDomain}" → "${domain}"`)
      currentDomain = domain
    }
  }).catch((err) => console.error(getLogTag(), 'onActivated error:', err))
})

chrome.tabs.onUpdated.addListener((_tabId, changeInfo, tab) => {
  if (changeInfo.status === 'complete' && tab.active) {
    const domain = domainFromUrl(tab.url)
    if (domain !== currentDomain) {
      console.log(getLogTag(), `Tab navigated: "${currentDomain}" → "${domain}"`)
      currentDomain = domain
    }
  }
})

chrome.windows.onFocusChanged.addListener((windowId) => {
  if (windowId === chrome.windows.WINDOW_ID_NONE) {
    console.log(getLogTag(), `Window focus lost (WINDOW_ID_NONE) — pausing tracking`)
    currentDomain = null
    return
  }
  getActiveFocusedDomain().then((domain) => {
    console.log(getLogTag(), `Window focus updated — Active domain: "${domain}"`)
    currentDomain = domain
  }).catch((err) => console.error(getLogTag(), 'onFocusChanged error:', err))
})

// ─── Service Worker Lifecycle & Initialization ───────────────────────────────

function ensureAlarmExists(): void {
  chrome.alarms.getAll((alarms) => {
    const exists = alarms.some((a) => a.name === ALARM_NAME)
    const tag = getLogTag()
    console.log(tag, `SW Lifecycle check | Alarm exists: ${exists}`)
    if (!exists) {
      console.log(tag, `Creating 1-minute recurring alarm "${ALARM_NAME}"`)
      chrome.alarms.create(ALARM_NAME, { periodInMinutes: 1 })
    }
  })
}

chrome.runtime.onInstalled.addListener((details) => {
  console.log(getLogTag(), `onInstalled (reason: ${details.reason}) — setting up alarm`)
  chrome.alarms.create(ALARM_NAME, { periodInMinutes: 1 })
})

// Always verify alarm exists when Service Worker spins up
ensureAlarmExists()

console.log(getLogTag(), '🚀 Service worker initialized')
