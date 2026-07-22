import { useState } from 'react'
import Sidebar, { type SectionId } from './components/Sidebar'

// ── Section components ──
import Dashboard from './sections/Dashboard'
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
  goals: Goals,
  habits: Habits,
  learning: Learning,
  projects: Projects,
  reading: Reading,
  finance: Finance,
  'weekly-review': WeeklyReview,
  settings: SettingsSection,
}

function App() {
  const [activeSection, setActiveSection] = useState<SectionId>('dashboard')
  const ActiveComponent = SECTIONS[activeSection]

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
