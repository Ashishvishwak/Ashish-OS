import { useState } from 'react'
import {
  Plus,
  Trash2,
  ChevronDown,
  ChevronUp,
  FolderKanban,
  Github,
  Globe,
  ExternalLink,
  BookOpen,
  FileText,
} from 'lucide-react'
import { useStorage } from '../storage/useStorage'
import Card from '../components/Card'
import ProgressBar from '../components/ProgressBar'
import type { Project } from '../types'

function generateId(): string {
  return 'project-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6)
}

export const DEFAULT_PROJECTS: Project[] = [
  {
    id: 'project-ashish-os',
    name: 'Ashish OS Chrome Extension',
    progress: 75,
    githubUrl: 'https://github.com/Ashishvishwak/Ashish-OS',
    liveUrl: 'https://github.com/Ashishvishwak/Ashish-OS',
    notes: '- Manifest V3 architecture with React 19 + TypeScript + Vite + Tailwind CSS\n- Chrome storage API local persistence with cross-tab sync\n- Minimalist design system: HSL palette, Inter typography, 12px radius cards, hairline borders',
    lessons: '- MV3 extension storage requires async Promise handling\n- Modular component structure makes step-by-step feature additions seamless',
  },
  {
    id: 'project-ai-orchestrator',
    name: 'Antigravity AI Subagent Orchestrator',
    progress: 45,
    githubUrl: 'https://github.com/Ashishvishwak/agent-orchestrator',
    liveUrl: 'https://agent-demo.vercel.app',
    notes: '- Autonomous multi-agent execution pipeline\n- Structured JSON tool-calling and subagent delegation\n- Real-time event streams & task lifecycle tracking',
    lessons: '- Prompt scoping and tight error handling prevent subagent loops\n- Context window management is vital for multi-turn sessions',
  },
  {
    id: 'project-fintech-tracker',
    name: 'FinTech Wealth & Investment Tracker',
    progress: 100,
    githubUrl: 'https://github.com/Ashishvishwak/fintech-dashboard',
    liveUrl: 'https://fintech-ashish.vercel.app',
    notes: '- Monthly income, expense, and investment balance tracker\n- Net worth trend breakdown and automated savings ratio calculation',
    lessons: '- Native CSS bar visualizations load significantly faster than heavy canvas charting libraries',
  },
]

export default function Projects() {
  const [projects, setProjects] = useStorage<Project[]>('projects', DEFAULT_PROJECTS)
  const [expandedProjectId, setExpandedProjectId] = useState<string | null>(DEFAULT_PROJECTS[0]?.id || null)
  const [newProjectName, setNewProjectName] = useState('')
  const [showAddForm, setShowAddForm] = useState(false)

  // ── Handlers ──

  function toggleExpand(id: string) {
    setExpandedProjectId((prev) => (prev === id ? null : id))
  }

  function handleAddProject(nameOverride?: string) {
    const name = (nameOverride || newProjectName).trim() || 'Untitled Project'

    const newProject: Project = {
      id: generateId(),
      name,
      progress: 0,
      githubUrl: '',
      liveUrl: '',
      notes: '',
      lessons: '',
    }

    setProjects((prev) => [...prev, newProject])
    setNewProjectName('')
    setShowAddForm(false)
    setExpandedProjectId(newProject.id) // Auto-expand for immediate editing
  }

  function handleDeleteProject(id: string) {
    setProjects((prev) => prev.filter((p) => p.id !== id))
    if (expandedProjectId === id) setExpandedProjectId(null)
  }

  function handleFieldChange<K extends keyof Project>(
    id: string,
    field: K,
    value: Project[K]
  ) {
    setProjects((prev) =>
      prev.map((p) => (p.id === id ? { ...p, [field]: value } : p))
    )
  }

  // Summary stats
  const totalProjects = projects.length
  const completedProjects = projects.filter((p) => p.progress === 100).length
  const avgProgress =
    totalProjects > 0
      ? Math.round(projects.reduce((acc, p) => acc + p.progress, 0) / totalProjects)
      : 0

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-semibold text-text">Projects Tracker</h2>
          <p className="text-sm text-text-muted mt-1">
            Track development progress, repositories, live deployments, and lessons.
          </p>
        </div>

        <button
          onClick={() => handleAddProject()}
          className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium bg-accent text-white rounded-lg hover:opacity-90 transition-opacity"
        >
          <Plus size={16} />
          <span>Add Project</span>
        </button>
      </div>

      {/* Add Project Custom Form Drawer */}
      {showAddForm && (
        <Card className="border-accent/40 bg-accent/5">
          <form
            onSubmit={(e) => {
              e.preventDefault()
              handleAddProject()
            }}
            className="flex items-center gap-3"
          >
            <input
              type="text"
              required
              placeholder="e.g. Ashish OS, AI Search Engine, SaaS Boilerplate..."
              value={newProjectName}
              onChange={(e) => setNewProjectName(e.target.value)}
              className="flex-1 px-3 py-2 text-sm bg-bg border border-border rounded-lg text-text focus:outline-none focus:border-accent"
              autoFocus
            />
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="px-3.5 py-2 text-xs font-medium text-text-muted border border-border rounded-lg hover:bg-bg"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 text-xs font-medium bg-accent text-white rounded-lg hover:opacity-90"
            >
              Create Project
            </button>
          </form>
        </Card>
      )}

      {/* Overall Progress Overview */}
      {totalProjects > 0 && (
        <Card>
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <FolderKanban size={18} className="text-accent" />
              <h3 className="text-xs font-medium uppercase tracking-wide text-text-muted">
                Overall Project Pipeline
              </h3>
            </div>
            <span className="text-xs font-semibold tabular-nums text-accent">
              {completedProjects} of {totalProjects} Shipped ({avgProgress}% Avg)
            </span>
          </div>
          <ProgressBar value={avgProgress} label={`${avgProgress}%`} />
        </Card>
      )}

      {/* Project Cards List */}
      <div className="space-y-4">
        {projects.map((project) => {
          const isExpanded = expandedProjectId === project.id

          return (
            <Card key={project.id} className="space-y-4">
              {/* Project Header Row */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3 flex-1 min-w-0">
                  <button
                    onClick={() => toggleExpand(project.id)}
                    className="p-1.5 rounded-lg bg-bg border border-border hover:border-accent text-text-muted hover:text-accent transition-colors shrink-0"
                  >
                    {isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                  </button>

                  <input
                    type="text"
                    value={project.name}
                    onChange={(e) =>
                      handleFieldChange(project.id, 'name', e.target.value)
                    }
                    placeholder="Project Name..."
                    className="text-base font-semibold text-text bg-transparent hover:bg-bg/50 focus:bg-bg border border-transparent focus:border-border rounded px-2 py-1 transition-colors flex-1 min-w-0 focus:outline-none"
                  />
                </div>

                {/* Right Actions & External Links */}
                <div className="flex items-center gap-3 shrink-0">
                  {/* Quick Links */}
                  {project.githubUrl && (
                    <a
                      href={project.githubUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      title="GitHub Repository"
                      className="p-1.5 text-text-muted hover:text-accent hover:bg-bg rounded-lg transition-colors"
                    >
                      <Github size={16} />
                    </a>
                  )}

                  {project.liveUrl && (
                    <a
                      href={project.liveUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      title="Live Deployment"
                      className="p-1.5 text-text-muted hover:text-accent hover:bg-bg rounded-lg transition-colors"
                    >
                      <Globe size={16} />
                    </a>
                  )}

                  {/* Progress Controls */}
                  <div className="flex items-center gap-2">
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={project.progress}
                      onChange={(e) =>
                        handleFieldChange(
                          project.id,
                          'progress',
                          Number(e.target.value)
                        )
                      }
                      className="w-24 accent-accent cursor-pointer"
                    />
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={project.progress}
                      onChange={(e) =>
                        handleFieldChange(
                          project.id,
                          'progress',
                          Math.min(100, Math.max(0, Number(e.target.value)))
                        )
                      }
                      className="w-14 px-2 py-1 text-xs text-right font-semibold tabular-nums bg-bg border border-border rounded-lg text-text focus:outline-none focus:border-accent"
                    />
                    <span className="text-xs font-medium text-text-muted">%</span>
                  </div>

                  <button
                    onClick={() => handleDeleteProject(project.id)}
                    title="Delete Project"
                    className="p-1.5 text-text-muted hover:text-red-400 hover:bg-bg rounded-lg transition-colors"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>

              {/* Progress bar under header */}
              <ProgressBar value={project.progress} />

              {/* Expanded Edit Details */}
              {isExpanded && (
                <div className="pt-4 border-t border-border space-y-4">
                  {/* Links Grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-semibold uppercase tracking-wide text-text-muted mb-1 flex items-center gap-1.5">
                        <Github size={12} /> GitHub Repository URL
                      </label>
                      <div className="flex gap-2">
                        <input
                          type="url"
                          placeholder="https://github.com/username/repo"
                          value={project.githubUrl}
                          onChange={(e) =>
                            handleFieldChange(project.id, 'githubUrl', e.target.value)
                          }
                          className="flex-1 px-3 py-1.5 text-xs bg-bg border border-border rounded-lg text-text focus:outline-none focus:border-accent"
                        />
                        {project.githubUrl && (
                          <a
                            href={project.githubUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-2.5 py-1.5 text-xs bg-accent/10 border border-accent/20 text-accent rounded-lg hover:bg-accent hover:text-white transition-colors flex items-center gap-1 shrink-0"
                          >
                            <ExternalLink size={12} /> Open
                          </a>
                        )}
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-semibold uppercase tracking-wide text-text-muted mb-1 flex items-center gap-1.5">
                        <Globe size={12} /> Live Deployment URL
                      </label>
                      <div className="flex gap-2">
                        <input
                          type="url"
                          placeholder="https://myproject.vercel.app"
                          value={project.liveUrl}
                          onChange={(e) =>
                            handleFieldChange(project.id, 'liveUrl', e.target.value)
                          }
                          className="flex-1 px-3 py-1.5 text-xs bg-bg border border-border rounded-lg text-text focus:outline-none focus:border-accent"
                        />
                        {project.liveUrl && (
                          <a
                            href={project.liveUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="px-2.5 py-1.5 text-xs bg-accent/10 border border-accent/20 text-accent rounded-lg hover:bg-accent hover:text-white transition-colors flex items-center gap-1 shrink-0"
                          >
                            <ExternalLink size={12} /> Open
                          </a>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Notes Field */}
                  <div>
                    <label className="block text-[11px] font-semibold uppercase tracking-wide text-text-muted mb-1 flex items-center gap-1.5">
                      <FileText size={12} /> Project Notes & Architecture Roadmap
                    </label>
                    <textarea
                      rows={4}
                      value={project.notes}
                      onChange={(e) =>
                        handleFieldChange(project.id, 'notes', e.target.value)
                      }
                      placeholder="Architecture, API endpoints, feature TODOs..."
                      className="w-full px-3 py-2 text-sm bg-bg border border-border rounded-lg text-text placeholder:text-text-muted/50 focus:outline-none focus:border-accent transition-colors font-mono"
                    />
                  </div>

                  {/* Lessons Learned Field */}
                  <div>
                    <label className="block text-[11px] font-semibold uppercase tracking-wide text-text-muted mb-1 flex items-center gap-1.5">
                      <BookOpen size={12} /> Lessons Learned & Retrospective
                    </label>
                    <textarea
                      rows={3}
                      value={project.lessons}
                      onChange={(e) =>
                        handleFieldChange(project.id, 'lessons', e.target.value)
                      }
                      placeholder="What worked well? What mistakes to avoid next time?"
                      className="w-full px-3 py-2 text-sm bg-bg border border-border rounded-lg text-text placeholder:text-text-muted/50 focus:outline-none focus:border-accent transition-colors font-mono"
                    />
                  </div>
                </div>
              )}
            </Card>
          )
        })}

        {/* Inviting Empty State */}
        {projects.length === 0 && (
          <Card className="text-center py-12">
            <FolderKanban size={36} className="mx-auto text-text-muted/40 mb-3" />
            <p className="text-base font-semibold text-text">No projects yet</p>
            <p className="text-sm text-text-muted mt-1 max-w-sm mx-auto">
              Add your first project to start tracking your build progress, GitHub links, and deployment URLs.
            </p>
            <button
              onClick={() => handleAddProject('My First Project')}
              className="mt-4 inline-flex items-center gap-2 px-4 py-2 text-sm font-medium bg-accent text-white rounded-lg hover:opacity-90 transition-opacity"
            >
              <Plus size={16} />
              <span>Add Your First Project</span>
            </button>
          </Card>
        )}
      </div>
    </div>
  )
}
