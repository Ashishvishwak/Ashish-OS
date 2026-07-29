import {
  LayoutDashboard,
  Activity,
  Target,
  CalendarCheck,
  GraduationCap,
  FolderKanban,
  BookOpen,
  Wallet,
  ClipboardList,
  Settings,
  type LucideIcon,
} from 'lucide-react'

// ===== Section definitions =====

export type SectionId =
  | 'dashboard'
  | 'activity'
  | 'goals'
  | 'habits'
  | 'learning'
  | 'projects'
  | 'reading'
  | 'finance'
  | 'weekly-review'
  | 'settings'

interface NavItem {
  id: SectionId
  label: string
  icon: LucideIcon
}

const NAV_ITEMS: NavItem[] = [
  { id: 'dashboard',   label: 'Dashboard',    icon: LayoutDashboard },
  { id: 'activity',    label: 'Activity',     icon: Activity },
  { id: 'goals',       label: 'Goals',        icon: Target },
  { id: 'habits',      label: 'Habits',       icon: CalendarCheck },
  { id: 'learning',    label: 'Learning',     icon: GraduationCap },
  { id: 'projects',    label: 'Projects',     icon: FolderKanban },
  { id: 'reading',     label: 'Reading',      icon: BookOpen },
  { id: 'finance',     label: 'Finance',      icon: Wallet },
  { id: 'weekly-review', label: 'Weekly Review', icon: ClipboardList },
  { id: 'settings',   label: 'Settings',     icon: Settings },
]

// ===== Component =====

interface SidebarProps {
  activeSection: SectionId
  onNavigate: (section: SectionId) => void
}

export default function Sidebar({ activeSection, onNavigate }: SidebarProps) {
  return (
    <aside className="fixed top-0 left-0 h-screen w-sidebar bg-surface border-r border-border flex flex-col z-10">
      {/* ── Logo ── */}
      <div className="px-5 pt-6 pb-4">
        <h1 className="text-lg font-semibold tracking-tight text-text">
          Ashish OS
        </h1>
        <p className="text-[11px] text-text-muted mt-0.5 tracking-wide uppercase">
          Command Center
        </p>
      </div>

      {/* ── Divider ── */}
      <div className="mx-4 h-px bg-border" />

      {/* ── Navigation ── */}
      <nav className="flex-1 px-3 py-4 space-y-0.5 overflow-y-auto">
        {NAV_ITEMS.map((item) => {
          const isActive = activeSection === item.id
          const Icon = item.icon

          return (
            <button
              key={item.id}
              onClick={() => onNavigate(item.id)}
              className={`
                w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium
                transition-all duration-150 ease-in-out
                ${
                  isActive
                    ? 'bg-accent/10 text-accent'
                    : 'text-text-muted hover:bg-bg hover:text-text'
                }
              `}
            >
              <Icon
                size={18}
                strokeWidth={isActive ? 2 : 1.5}
                className="shrink-0"
              />
              <span>{item.label}</span>
            </button>
          )
        })}
      </nav>

      {/* ── Footer ── */}
      <div className="px-5 py-4 border-t border-border">
        <p className="text-[10px] text-text-muted tracking-wide">
          v1.0.0 · Phase 1
        </p>
      </div>
    </aside>
  )
}
