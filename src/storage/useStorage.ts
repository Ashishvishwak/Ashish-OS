import { useState, useEffect, useCallback, useRef } from 'react'

// ===== Environment detection =====

/**
 * Returns true when running inside a Chrome extension context
 * where chrome.storage.local is available.
 */
function isChromeStorageAvailable(): boolean {
  try {
    return (
      typeof chrome !== 'undefined' &&
      typeof chrome.storage !== 'undefined' &&
      typeof chrome.storage.local !== 'undefined' &&
      typeof chrome.storage.local.get === 'function'
    )
  } catch {
    return false
  }
}

const CHROME_STORAGE = isChromeStorageAvailable()

// Log once at startup so you can verify in DevTools
console.log(
  `[useStorage] chrome.storage.local available: ${CHROME_STORAGE}`
)

// ===== In-memory fallback (for `npm run dev` outside the extension) =====

const memoryStore: Record<string, unknown> = {}
const memoryListeners: Record<string, Set<(value: unknown) => void>> = {}

function memoryGet<T>(key: string, defaultValue: T): T {
  return key in memoryStore ? (memoryStore[key] as T) : defaultValue
}

function memorySet<T>(key: string, value: T): void {
  memoryStore[key] = value
  memoryListeners[key]?.forEach((listener) => listener(value))
}

function memorySubscribe(
  key: string,
  listener: (value: unknown) => void
): () => void {
  if (!memoryListeners[key]) {
    memoryListeners[key] = new Set()
  }
  memoryListeners[key].add(listener)
  return () => {
    memoryListeners[key].delete(listener)
  }
}

// ===== The hook =====

/**
 * `useStorage<T>(key, defaultValue)` — a drop-in replacement for `useState`
 * that persists to `chrome.storage.local` and syncs across tabs.
 *
 * Falls back to in-memory state when chrome.storage isn't available
 * (e.g. during local dev with `npm run dev`).
 *
 * @example
 * const [tasks, setTasks] = useStorage<Task[]>('daily-tasks', [])
 */
export function useStorage<T>(
  key: string,
  defaultValue: T
): [T, (value: T | ((prev: T) => T)) => void] {
  const [state, setState] = useState<T>(defaultValue)
  const [loaded, setLoaded] = useState(false)
  const stateRef = useRef<T>(defaultValue)

  // Keep ref in sync so the updater function always has the latest value
  stateRef.current = state

  // --- Initial load ---
  useEffect(() => {
    let cancelled = false

    if (CHROME_STORAGE) {
      chrome.storage.local.get([key]).then((result) => {
        if (cancelled) return
        if (key in result) {
          const stored = result[key] as T
          console.log(`[useStorage] loaded "${key}":`, stored)
          setState(stored)
          stateRef.current = stored
        } else {
          console.log(`[useStorage] no stored value for "${key}", using default`)
        }
        setLoaded(true)
      }).catch((err) => {
        console.warn(`[useStorage] failed to read "${key}":`, err)
        if (!cancelled) setLoaded(true)
      })
    } else {
      const stored = memoryGet(key, defaultValue)
      setState(stored)
      stateRef.current = stored
      setLoaded(true)
    }

    return () => {
      cancelled = true
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])

  // --- Cross-tab / cross-component sync ---
  useEffect(() => {
    if (CHROME_STORAGE) {
      const handleChanged = (
        changes: { [k: string]: chrome.storage.StorageChange },
        areaName: string
      ) => {
        if (areaName === 'local' && key in changes) {
          const newValue = changes[key].newValue as T
          console.log(`[useStorage] sync "${key}":`, newValue)
          setState(newValue)
          stateRef.current = newValue
        }
      }
      chrome.storage.onChanged.addListener(handleChanged)
      return () => chrome.storage.onChanged.removeListener(handleChanged)
    } else {
      return memorySubscribe(key, (value) => {
        setState(value as T)
        stateRef.current = value as T
      })
    }
  }, [key])

  // --- Setter (supports functional updates like useState) ---
  const setValue = useCallback(
    (value: T | ((prev: T) => T)) => {
      const nextValue =
        value instanceof Function ? value(stateRef.current) : value

      setState(nextValue)
      stateRef.current = nextValue

      if (CHROME_STORAGE) {
        chrome.storage.local.set({ [key]: nextValue }).then(() => {
          console.log(`[useStorage] saved "${key}":`, nextValue)
        }).catch((err) => {
          console.error(`[useStorage] failed to save "${key}":`, err)
        })
      } else {
        memorySet(key, nextValue)
      }
    },
    [key]
  )

  return [loaded ? state : defaultValue, setValue]
}
