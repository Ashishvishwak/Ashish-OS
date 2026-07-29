import { useState, useEffect } from 'react'
import Sidebar, { type SectionId } from './components/Sidebar'
import Onboarding from './components/Onboarding'
import { useStorage } from './storage/useStorage'

// ── Section components ──
import Dashboard from './sections/Dashboard'
import ActivitySection from './sections/Activity'
import Goals from './sections/Goals'
import Habits from './sections/Habits'
import Learning from './sections/Learning'
import Projects from './sections/Projects'
import Reading from './sections/Reading'
import Finance from './sections/Finance'
import WeeklyReview from './sections/WeeklyReview'
import SettingsSection from './sections/Settings'

// ── Section registry ──
const SECTIONS: Record<SectionId, React.ComponentType> = {
  dashboard: Dashboard,
  activity: ActivitySection,
  goals: Goals,
  habits: Habits,
  learning: Learning,
  projects: Projects,
  reading: Reading,
  finance: Finance,
  'weekly-review': WeeklyReview,
  settings: SettingsSection,
}

function getSystemPreference(): 'light' | 'dark' {
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

function App() {
  const [activeSection, setActiveSection] = useState<SectionId>('dashboard')
  const [userName, setUserName] = useStorage<string>('userName', '')
  const ActiveComponent = SECTIONS[activeSection]

  // Apply persisted theme on first mount (before Settings component mounts)
  useEffect(() => {
    const isChromeAvailable =
      typeof chrome !== 'undefined' &&
      typeof chrome.storage !== 'undefined' &&
      typeof chrome.storage.local?.get === 'function'

    if (isChromeAvailable) {
      chrome.storage.local.get(['ashish-os-theme'], (result) => {
        const mode: 'light' | 'dark' | 'system' = result['ashish-os-theme'] ?? 'light'
        const resolved = mode === 'system' ? getSystemPreference() : mode
        if (resolved === 'dark') {
          document.documentElement.classList.add('dark')
        } else {
          document.documentElement.classList.remove('dark')
        }
      })
    }
  }, [])

  // Show onboarding until a name is stored
  if (!userName) {
    return <Onboarding onComplete={(name) => setUserName(name)} />
  }

  return (
    <div className="flex h-screen w-screen bg-bg">
      {/* ── Fixed sidebar ── */}
      <Sidebar activeSection={activeSection} onNavigate={setActiveSection} />

      {/* ── Main content area (offset by sidebar width) ── */}
      <main className="ml-sidebar flex-1 overflow-y-auto">
        <div className="max-w-4xl mx-auto px-8 py-8">
          <ActiveComponent />
        </div>
      </main>
    </div>
  )
}

export default App
