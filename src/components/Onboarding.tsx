import { useState } from 'react'
import { Sparkles } from 'lucide-react'

interface OnboardingProps {
  onComplete: (name: string) => void
}

export default function Onboarding({ onComplete }: OnboardingProps) {
  const [name, setName] = useState('')

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const trimmed = name.trim()
    if (!trimmed) return
    onComplete(trimmed)
  }

  return (
    <div className="flex items-center justify-center min-h-screen w-full bg-bg">
      <div className="w-full max-w-md px-6">
        {/* Logo mark */}
        <div className="flex justify-center mb-8">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-accent flex items-center justify-center">
              <Sparkles size={18} className="text-white" />
            </div>
            <span className="text-xl font-bold text-text tracking-tight">Ashish OS</span>
          </div>
        </div>

        {/* Card */}
        <div className="bg-surface border border-border rounded-card p-8 transition-colors duration-150">
          <h1 className="text-2xl font-semibold text-text mb-1">Welcome 👋</h1>
          <p className="text-sm text-text-muted mb-6">
            What should we call you? We'll use this to personalise your dashboard.
          </p>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="user-name-input"
                className="block text-xs font-semibold uppercase tracking-wide text-text-muted mb-1.5"
              >
                Your name
              </label>
              <input
                id="user-name-input"
                type="text"
                autoFocus
                required
                maxLength={40}
                placeholder="e.g. Ashish, Alex, Priya..."
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-bg border border-border rounded-lg text-text placeholder:text-text-muted/40 focus:outline-none focus:border-accent transition-colors"
              />
            </div>

            <button
              type="submit"
              disabled={!name.trim()}
              className="w-full py-2.5 text-sm font-semibold bg-accent text-white rounded-lg hover:opacity-90 transition-opacity disabled:opacity-40 disabled:cursor-not-allowed"
            >
              Get Started →
            </button>
          </form>
        </div>

        <p className="text-center text-xs text-text-muted mt-4">
          You can change this anytime in Settings.
        </p>
      </div>
    </div>
  )
}
