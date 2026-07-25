import { useState } from 'react'
import {
  Plus,
  Trash2,
  ChevronDown,
  ChevronUp,
  BookOpen,
  Quote,
  FileText,
  Lightbulb,
  ExternalLink,
  CheckCircle2,
  BookMarked,
} from 'lucide-react'
import { useStorage } from '../storage/useStorage'
import Card from '../components/Card'
import ProgressBar from '../components/ProgressBar'
import type { Book } from '../types'

type BookSubTab = 'notes' | 'quotes' | 'summary' | 'lessons'

function generateId(): string {
  return 'book-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6)
}

function extractUrls(text: string): string[] {
  if (!text) return []
  const urlRegex = /(https?:\/\/[^\s]+)/g
  const matches = text.match(urlRegex)
  return matches ? Array.from(new Set(matches)) : []
}

export const DEFAULT_BOOKS: Book[] = [
  {
    id: 'book-atomic-habits',
    title: 'Atomic Habits',
    status: 'In Progress',
    progress: 65,
    notes: 'Core thesis: You do not rise to the level of your goals. You fall to the level of your systems.\nFour Laws of Behavior Change:\n1. Make it obvious\n2. Make it attractive\n3. Make it easy\n4. Make it satisfying',
    quotes: '"Every action you take is a vote for the type of person you wish to become."\n"You get what you repeat."',
    summary: 'A definitive, practical framework for self-improvement. Small 1% gains compound exponentially over time.',
    lessons: 'Focus on identity-based habits rather than outcome-based goals.',
  },
  {
    id: 'book-deep-work',
    title: 'Deep Work',
    status: 'Finished',
    progress: 100,
    notes: 'Deep work is the ability to focus without distraction on a cognitively demanding task. It makes you better at what you do and provides the sense of true fulfillment.',
    quotes: '"If you don\'t produce, you won\'t thrive—no matter how skilled or talented you are."\n"Clarity about what matters provides clarity about what does not."',
    summary: 'Rules for focused success in a distracted world.',
    lessons: 'Schedule deep work blocks in advance and rigorously eliminate superficial distractions.',
  },
  {
    id: 'book-psychology-of-money',
    title: 'The Psychology of Money',
    status: 'Finished',
    progress: 100,
    notes: 'Doing well with money has little to do with how smart you are and a lot to do with how you behave. Financial success is not a hard science, it\'s a soft skill.',
    quotes: '"Spending money to show people how much money you have is the fastest way to have less money."\n"Wealth is what you don\'t see."',
    summary: '19 short stories exploring the strange ways people think about money.',
    lessons: 'Highest form of wealth is the ability to wake up every morning and say "I can do whatever I want today."',
  },
  {
    id: 'book-ddia',
    title: 'Designing Data-Intensive Applications',
    status: 'Not Started',
    progress: 0,
    notes: 'Key topics to master: Replication lag, Partitioning, Transactions (ACID vs BASE), Consensus protocols (Raft, Paxos).',
    quotes: '',
    summary: 'Comprehensive textbook on distributed systems, databases, and reliable system architecture.',
    lessons: '',
  },
]

export default function Reading() {
  const [books, setBooks] = useStorage<Book[]>('books', DEFAULT_BOOKS)
  const [expandedBookId, setExpandedBookId] = useState<string | null>(DEFAULT_BOOKS[0]?.id || null)
  const [activeTabMap, setActiveTabMap] = useState<Record<string, BookSubTab>>({})
  const [newBookTitle, setNewBookTitle] = useState('')
  const [showAddForm, setShowAddForm] = useState(false)

  // ── Handlers ──

  function toggleExpand(id: string) {
    setExpandedBookId((prev) => (prev === id ? null : id))
  }

  function handleAddBook(titleOverride?: string) {
    const title = (titleOverride || newBookTitle).trim() || 'Untitled Book'

    const newBook: Book = {
      id: generateId(),
      title,
      status: 'Not Started',
      progress: 0,
      notes: '',
      quotes: '',
      summary: '',
      lessons: '',
    }

    setBooks((prev) => [...prev, newBook])
    setNewBookTitle('')
    setShowAddForm(false)
    setExpandedBookId(newBook.id) // Auto-expand for immediate editing
  }

  function handleDeleteBook(id: string) {
    setBooks((prev) => prev.filter((b) => b.id !== id))
    if (expandedBookId === id) setExpandedBookId(null)
  }

  function handleFieldChange<K extends keyof Book>(
    id: string,
    field: K,
    value: Book[K]
  ) {
    setBooks((prev) =>
      prev.map((b) => {
        if (b.id !== id) return b
        const updated = { ...b, [field]: value }

        // Adjust progress if status changes
        if (field === 'status') {
          if (value === 'Finished') updated.progress = 100
          else if (value === 'Not Started') updated.progress = 0
          else if (value === 'In Progress' && updated.progress === 100) updated.progress = 50
        }

        return updated
      })
    )
  }

  function setSubTab(bookId: string, tab: BookSubTab) {
    setActiveTabMap((prev) => ({ ...prev, [bookId]: tab }))
  }

  // Summary stats
  const totalBooks = books.length
  const finishedCount = books.filter((b) => b.status === 'Finished').length
  const inProgressCount = books.filter((b) => b.status === 'In Progress').length

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-semibold text-text">Reading Tracker</h2>
          <p className="text-sm text-text-muted mt-1">
            Track books, takeaways, key quotes, and reading progress.
          </p>
        </div>

        <button
          onClick={() => handleAddBook()}
          className="inline-flex items-center gap-2 px-3.5 py-2 text-sm font-medium bg-accent text-white rounded-lg hover:opacity-90 transition-opacity"
        >
          <Plus size={16} />
          <span>Add Book</span>
        </button>
      </div>

      {/* Add Book Custom Form Drawer */}
      {showAddForm && (
        <Card className="border-accent/40 bg-accent/5">
          <form
            onSubmit={(e) => {
              e.preventDefault()
              handleAddBook()
            }}
            className="flex items-center gap-3"
          >
            <input
              type="text"
              required
              placeholder="e.g. Atomic Habits, Deep Work, Psychology of Money..."
              value={newBookTitle}
              onChange={(e) => setNewBookTitle(e.target.value)}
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
              Create Book Entry
            </button>
          </form>
        </Card>
      )}

      {/* Overall Reading Overview */}
      {totalBooks > 0 && (
        <Card className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <BookMarked size={20} className="text-accent" />
            <div>
              <h3 className="text-xs font-medium uppercase tracking-wide text-text-muted">
                Library Stats
              </h3>
              <p className="text-sm font-semibold text-text mt-0.5">
                {finishedCount} Finished · {inProgressCount} In Progress · {totalBooks - finishedCount - inProgressCount} Want to Read
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-full bg-accent text-white">
              <CheckCircle2 size={12} /> {finishedCount}/{totalBooks} Read
            </span>
          </div>
        </Card>
      )}

      {/* Book Cards List */}
      <div className="space-y-4">
        {books.map((book) => {
          const isExpanded = expandedBookId === book.id
          const activeSubTab = activeTabMap[book.id] || 'notes'
          const currentContent = book[activeSubTab] || ''
          const urls = extractUrls(currentContent)

          return (
            <Card key={book.id} className="space-y-4">
              {/* Header Row */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3 flex-1 min-w-0">
                  <button
                    onClick={() => toggleExpand(book.id)}
                    className="p-1.5 rounded-lg bg-bg border border-border hover:border-accent text-text-muted hover:text-accent transition-colors shrink-0"
                  >
                    {isExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                  </button>

                  <input
                    type="text"
                    value={book.title}
                    onChange={(e) =>
                      handleFieldChange(book.id, 'title', e.target.value)
                    }
                    placeholder="Book Title..."
                    className="text-base font-semibold text-text bg-transparent hover:bg-bg/50 focus:bg-bg border border-transparent focus:border-border rounded px-2 py-1 transition-colors flex-1 min-w-0 focus:outline-none"
                  />
                </div>

                {/* Status & Controls */}
                <div className="flex items-center gap-3 shrink-0 flex-wrap">
                  {/* Status Dropdown / Badge */}
                  <select
                    value={book.status}
                    onChange={(e) =>
                      handleFieldChange(
                        book.id,
                        'status',
                        e.target.value as Book['status']
                      )
                    }
                    className={`
                      px-2.5 py-1 text-xs font-semibold rounded-full border transition-colors cursor-pointer focus:outline-none
                      ${
                        book.status === 'Finished'
                          ? 'bg-accent text-white border-accent'
                          : book.status === 'In Progress'
                          ? 'bg-accent/10 border-accent/30 text-accent'
                          : 'bg-border/40 text-text-muted border-border'
                      }
                    `}
                  >
                    <option value="Not Started" className="bg-surface text-text">
                      Not Started
                    </option>
                    <option value="In Progress" className="bg-surface text-text">
                      In Progress
                    </option>
                    <option value="Finished" className="bg-surface text-text">
                      Finished
                    </option>
                  </select>

                  {/* Progress Controls (shown only when In Progress) */}
                  {book.status === 'In Progress' && (
                    <div className="flex items-center gap-2">
                      <input
                        type="range"
                        min={0}
                        max={100}
                        value={book.progress}
                        onChange={(e) =>
                          handleFieldChange(
                            book.id,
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
                        value={book.progress}
                        onChange={(e) =>
                          handleFieldChange(
                            book.id,
                            'progress',
                            Math.min(100, Math.max(0, Number(e.target.value)))
                          )
                        }
                        className="w-14 px-2 py-1 text-xs text-right font-semibold tabular-nums bg-bg border border-border rounded-lg text-text focus:outline-none focus:border-accent"
                      />
                      <span className="text-xs font-medium text-text-muted">%</span>
                    </div>
                  )}

                  <button
                    onClick={() => handleDeleteBook(book.id)}
                    title="Delete Book"
                    className="p-1.5 text-text-muted hover:text-red-400 hover:bg-bg rounded-lg transition-colors"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>

              {/* Progress Bar under header (shown only when In Progress) */}
              {book.status === 'In Progress' && (
                <ProgressBar value={book.progress} label={`${book.progress}%`} />
              )}

              {/* Expanded Sub-tabs Section */}
              {isExpanded && (
                <div className="pt-3 border-t border-border space-y-3">
                  {/* Tab Navigation Buttons */}
                  <div className="flex flex-wrap gap-2 border-b border-border pb-2">
                    {[
                      { id: 'notes' as BookSubTab, label: 'Notes', icon: FileText },
                      { id: 'quotes' as BookSubTab, label: 'Quotes', icon: Quote },
                      { id: 'summary' as BookSubTab, label: 'Summary', icon: BookOpen },
                      { id: 'lessons' as BookSubTab, label: 'Lessons', icon: Lightbulb },
                    ].map((tab) => {
                      const Icon = tab.icon
                      const isActive = activeSubTab === tab.id
                      return (
                        <button
                          key={tab.id}
                          onClick={() => setSubTab(book.id, tab.id)}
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
                      {activeSubTab.toUpperCase()} ({book.title})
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
                        handleFieldChange(book.id, activeSubTab, e.target.value)
                      }
                      placeholder={`Add ${activeSubTab} for ${book.title}... (auto-saved)`}
                      className="w-full px-3 py-2.5 text-sm bg-bg border border-border rounded-lg text-text placeholder:text-text-muted/50 focus:outline-none focus:border-accent transition-colors font-mono"
                    />
                  </div>
                </div>
              )}
            </Card>
          )
        })}

        {/* Empty State */}
        {books.length === 0 && (
          <Card className="text-center py-12">
            <BookOpen size={36} className="mx-auto text-text-muted/40 mb-3" />
            <p className="text-base font-semibold text-text">No books yet</p>
            <p className="text-sm text-text-muted mt-1 max-w-sm mx-auto">
              Add your first book to start tracking your reading list, key quotes, summaries, and core lessons.
            </p>
            <button
              onClick={() => handleAddBook('My First Book')}
              className="mt-4 inline-flex items-center gap-2 px-4 py-2 text-sm font-medium bg-accent text-white rounded-lg hover:opacity-90 transition-opacity"
            >
              <Plus size={16} />
              <span>Add Your First Book</span>
            </button>
          </Card>
        )}
      </div>
    </div>
  )
}
