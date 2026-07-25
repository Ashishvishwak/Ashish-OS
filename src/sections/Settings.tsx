import { useEffect } from 'react'
import { Moon, Sun, Monitor } from 'lucide-react'
import { useStorage } from '../storage/useStorage'
import Card from '../components/Card'

type ThemeMode = 'light' | 'dark' | 'system'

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
