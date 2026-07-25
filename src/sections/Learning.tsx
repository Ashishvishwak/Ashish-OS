import { useState } from 'react'
import { Plus, Trash2, ChevronDown, ChevronUp, FileText, Video, FolderGit2, RotateCcw, GraduationCap, ExternalLink } from 'lucide-react'
import { useStorage } from '../storage/useStorage'
import Card from '../components/Card'
import ProgressBar from '../components/ProgressBar'
import type { Topic } from '../types'

export const DEFAULT_TOPICS: Topic[] = [
  {
    id: 'topic-react',
    name: 'React',
    progress: 75,
    notes: 'Mastering React 19 hooks, concurrent rendering, custom hooks, and state management.',
    videos: '- React 19 Full Course (YouTube)\n- Advanced React Patterns by Kent C. Dodds',
    projects: '- Ashish OS Chrome Extension\n- Next.js AI Portfolio',
    revision: 'Review useEffect dependency rules, custom useStorage synchronization, and memoization.',
  },
  {
    id: 'topic-node',
    name: 'Node',
    progress: 65,
    notes: 'Node.js event loop, streams, buffer management, async execution context.',
    videos: '- Node.js Architecture Deep Dive\n- Building Scalable Microservices with Node\n- https://claude.ai/chat/53962ab2-7c46-4ad6-b3fc-8d0dff49061d',
    projects: '- Authentication Microservice\n- Real-time WebSocket Gateway',
    revision: 'Review microtasks vs macrotasks queues, worker threads, and memory leak debugging.',
  },
  {
    id: 'topic-dsa',
    name: 'DSA',
    progress: 50,
    notes: 'Data Structures & Algorithms: Graphs, Dynamic Programming, Trees, Sliding Window.',
    videos: '- NeetCode 150 Solutions Walkthrough\n- MIT 6.006 Algorithms',
    projects: '- Custom Graph Traversal Visualizer\n- Algo Practice Repository',
    revision: 'Re-solve LRU Cache, Binary Tree Level Order Traversal, and Merge K Sorted Lists.',
  },
  {
    id: 'topic-ai',
    name: 'AI',
    progress: 55,
    notes: 'LLM Agentic Tool Loops, Subagents, Prompting Frameworks, RAG Architectures.',
    videos: '- DeepMind Advanced Agentic AI Course\n- Building Production-Grade RAG Systems',
    projects: '- Antigravity Subagent Orchestrator\n- PDF Knowledge Retrieval Pipeline',
    revision: 'Review token window management, function calling JSON schemas, and vector search indexing.',
  },
  {
    id: 'topic-finance',
    name: 'Finance',
    progress: 40,
    notes: 'Personal Finance: SIP investments, Emergency Funds, Asset Allocation, Compound Growth.',
    videos: '- Asset Allocation & Wealth Creation Masterclass',
    projects: '- Monthly Wealth & Net Worth Tracker',
    revision: 'Rebalance portfolio quarterly and optimize emergency fund ratio.',
  },
  {
    id: 'topic-english',
    name: 'English',
    progress: 80,
    notes: 'Technical Communication, Public Speaking, Clear Documentation, Active Voice Writing.',
    videos: '- Executive Communication & Public Speaking for Engineers',
    projects: '- Daily Build in Public Tech Articles',
    revision: 'Practice active-voice sentence structures and concise tech writing.',
  },
]

type SubTab = 'notes' | 'videos' | 'projects' | 'revision'

function generateId(): string {
  return 'topic-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6)
}

function extractUrls(text: string): string[] {
  if (!text) return []
  const urlRegex = /(https?:\/\/[^\s]+)/g
  const matches = text.match(urlRegex)
  return matches ? Array.from(new Set(matches)) : []
}

export default function Learning() {
  const [topics, setTopics] = useStorage<Topic[]>('topics', DEFAULT_TOPICS)

  // Accordion & Tab State
  const [expandedTopicId, setExpandedTopicId] = useState<string | null>(DEFAULT_TOPICS[0]?.id || null)
  const [activeTabMap, setActiveTabMap] = useState<Record<string, SubTab>>({})

  // Form State
  const [newTopicName, setNewTopicName] = useState('')
  const [showAddForm, setShowAddForm] = useState(false)

  // ── Handlers ──

  function toggleExpand(id: string) {
    setExpandedTopicId((prev) => (prev === id ? null : id))
  }

  function handleProgressChange(id: string, newProgress: number) {
    const clamped = Math.min(100, Math.max(0, newProgress))
    setTopics((prev) =>
      prev.map((t) => (t.id === id ? { ...t, progress: clamped } : t))
    )
  }

  function handleFieldChange(id: string, field: SubTab, value: string) {
    setTopics((prev) =>
      prev.map((t) => (t.id === id ? { ...t, [field]: value } : t))
    )
  }

  function setSubTab(topicId: string, tab: SubTab) {
    setActiveTabMap((prev) => ({ ...prev, [topicId]: tab }))
  }

  function handleAddTopic(e: React.FormEvent) {
    e.preventDefault()
    if (!newTopicName.trim()) return

    const newTopic: Topic = {
      id: generateId(),
      name: newTopicName.trim(),
      progress: 0,
      notes: '',
      videos: '',
      projects: '',
      revision: '',
    }

    setTopics((prev) => [...prev, newTopic])
    setNewTopicName('')
    setShowAddForm(false)
    setExpandedTopicId(newTopic.id)
  }

  function handleDeleteTopic(id: string) {
    setTopics((prev) => prev.filter((t) => t.id !== id))
    if (expandedTopicId === id) setExpandedTopicId(null)
  }

  // Summary calculation
  const totalProgress = topics.reduce((acc, t) => acc + t.progress, 0)
  const avgProgress = topics.length > 0 ? Math.round(totalProgress / topics.length) : 0

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-semibold text-text">Learning Tracker</h2>
          <p className="text-sm text-text-muted mt-1">
            Track knowledge acquisition, study materials, and revision notes.
          </p>
        </div>

        <button
          onClick={() => setShowAddForm(!showAddForm)}
          className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium bg-accent text-white rounded-lg hover:opacity-90 transition-opacity"
        >
          <Plus size={16} />
          <span>Add Topic</span>
        </button>
      </div>

      {/* Add Topic Form */}
      {showAddForm && (
        <Card className="border-accent/40 bg-accent/5">
          <form onSubmit={handleAddTopic} className="flex items-center gap-3">
            <input
              type="text"
              required
              placeholder="e.g. System Design, GraphQL, Rust..."
              value={newTopicName}
              onChange={(e) => setNewTopicName(e.target.value)}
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
              Save Topic
            </button>
          </form>
        </Card>
      )}

      {/* Overall Progress Overview */}
      <Card>
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <GraduationCap size={18} className="text-accent" />
            <h3 className="text-xs font-medium uppercase tracking-wide text-text-muted">
              Overall Learning Mastery
            </h3>
          </div>
          <span className="text-xs font-semibold tabular-nums text-accent">
            {avgProgress}% Average
          </span>
        </div>
        <ProgressBar value={avgProgress} label={`${avgProgress}%`} />
      </Card>

      {/* Topics List */}
      <div className="space-y-4">
        {topics.map((topic) => {
          const isExpanded = expandedTopicId === topic.id
          const activeSubTab = activeTabMap[topic.id] || 'notes'
          const currentContent = topic[activeSubTab] || ''
          const urls = extractUrls(currentContent)

          return (
            <Card key={topic.id} className="space-y-4">
              {/* Topic Header Row */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <button
                  onClick={() => toggleExpand(topic.id)}
                  className="flex items-center gap-3 text-left group flex-1 min-w-0"
                >
                  <span className="p-1.5 rounded-lg bg-bg border border-border group-hover:border-accent text-text-muted group-hover:text-accent transition-colors">
                    {isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                  </span>
                  <h3 className="text-base font-semibold text-text group-hover:text-accent transition-colors truncate">
                    {topic.name}
                  </h3>
                </button>

                {/* Progress Control */}
                <div className="flex items-center gap-3 shrink-0">
                  <div className="flex items-center gap-2">
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={topic.progress}
                      onChange={(e) =>
                        handleProgressChange(topic.id, Number(e.target.value))
                      }
                      className="w-24 accent-accent cursor-pointer"
                    />
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={topic.progress}
                      onChange={(e) =>
                        handleProgressChange(topic.id, Number(e.target.value))
                      }
                      className="w-14 px-2 py-1 text-xs text-right font-semibold tabular-nums bg-bg border border-border rounded-lg text-text focus:outline-none focus:border-accent"
                    />
                    <span className="text-xs font-medium text-text-muted">%</span>
                  </div>

                  <button
                    onClick={() => handleDeleteTopic(topic.id)}
                    title="Delete Topic"
                    className="p-1.5 text-text-muted hover:text-red-400 hover:bg-bg rounded-lg transition-colors"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>

              {/* Progress Bar under header */}
              <ProgressBar value={topic.progress} />

              {/* Expanded Sub-tabs Section */}
              {isExpanded && (
                <div className="pt-3 border-t border-border space-y-3">
                  {/* Tab Navigation Buttons */}
                  <div className="flex flex-wrap gap-2 border-b border-border pb-2">
                    {[
                      { id: 'notes' as SubTab, label: 'Notes', icon: FileText },
                      { id: 'videos' as SubTab, label: 'Videos', icon: Video },
                      { id: 'projects' as SubTab, label: 'Projects', icon: FolderGit2 },
                      { id: 'revision' as SubTab, label: 'Revision', icon: RotateCcw },
                    ].map((tab) => {
                      const Icon = tab.icon
                      const isActive = activeSubTab === tab.id
                      return (
                        <button
                          key={tab.id}
                          onClick={() => setSubTab(topic.id, tab.id)}
                          className={`
                            flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all duration-150
                            ${
                              isActive
                                ? 'bg-accent text-white shadow-sm'
                                : 'bg-bg text-text-muted hover:text-text hover:bg-surface border border-border'
                            }
                          `}
                        >
                          <Icon size={14} />
                          <span>{tab.label}</span>
                        </button>
                      )
                    })}
                  </div>

                  {/* Sub-tab Content Area */}
                  <div>
                    <label className="block text-[11px] font-medium uppercase tracking-wide text-text-muted mb-1.5">
                      {activeSubTab.toUpperCase()} ({topic.name})
                    </label>

                    {/* Detected Clickable Links Bar */}
                    {urls.length > 0 && (
                      <div className="mb-2 space-y-1 bg-accent/5 border border-accent/20 rounded-lg p-2.5">
                        <span className="text-[11px] font-semibold text-accent uppercase tracking-wide flex items-center gap-1.5 mb-1.5">
                          <ExternalLink size={12} /> Clickable Links ({urls.length})
                        </span>
                        <div className="flex flex-wrap gap-2">
                          {urls.map((url) => (
                            <a
                              key={url}
                              href={url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium bg-surface border border-border hover:border-accent text-accent rounded-md transition-colors truncate max-w-full"
                            >
                              <ExternalLink size={12} className="shrink-0" />
                              <span className="truncate">{url}</span>
                            </a>
                          ))}
                        </div>
                      </div>
                    )}

                    <textarea
                      rows={5}
                      value={currentContent}
                      onChange={(e) =>
                        handleFieldChange(topic.id, activeSubTab, e.target.value)
                      }
                      placeholder={`Add ${activeSubTab} for ${topic.name}... Paste URLs here to make them clickable above! (auto-saved)`}
                      className="w-full px-3 py-2.5 text-sm bg-bg border border-border rounded-lg text-text placeholder:text-text-muted/50 focus:outline-none focus:border-accent transition-colors font-mono"
                    />
                  </div>
                </div>
              )}
            </Card>
          )
        })}

        {topics.length === 0 && (
          <Card className="text-center py-12">
            <GraduationCap size={32} className="mx-auto text-text-muted/40 mb-3" />
            <p className="text-sm text-text-muted font-medium">No learning topics added yet.</p>
            <p className="text-xs text-text-muted mt-1">
              Click "Add Topic" to start tracking your learning progress.
            </p>
          </Card>
        )}
      </div>
    </div>
  )
}
