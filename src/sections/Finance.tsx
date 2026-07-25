import { useState, useEffect } from 'react'
import {
  TrendingUp,
  Wallet,
  PiggyBank,
  ShoppingCart,
  Edit3,
  Check,
} from 'lucide-react'
import { useStorage } from '../storage/useStorage'
import Card from '../components/Card'
import MonthPicker from '../components/MonthPicker'
import type { FinanceEntry } from '../types'

// ── Helpers ──

function getCurrentMonthKey(): string {
  const now = new Date()
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
}

function formatMonthLabel(monthKey: string): string {
  const [year, month] = monthKey.split('-')
  const d = new Date(Number(year), Number(month) - 1, 1)
  return d.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })
}

function formatCurrency(value: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(value)
}

function generateId(): string {
  return 'fe-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6)
}

// ── Default seed data ──

const DEFAULT_ENTRIES: FinanceEntry[] = [
  { id: 'fe-2026-05', month: '2026-05', income: 75000, expense: 28000, investment: 15000 },
  { id: 'fe-2026-06', month: '2026-06', income: 82000, expense: 31000, investment: 18000 },
  { id: 'fe-2026-07', month: '2026-07', income: 90000, expense: 29500, investment: 20000 },
]

// ── Bar segment ──

interface BarSegmentProps {
  label: string
  value: number
  total: number
  opacity: string
  icon: React.ReactNode
  color?: string
}

function BarSegment({ label, value, total, opacity, icon, color = 'bg-accent' }: BarSegmentProps) {
  const widthPct = total > 0 ? Math.max(2, (Math.abs(value) / total) * 100) : 0

  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between text-xs">
        <div className="flex items-center gap-1.5 font-medium text-text-muted">
          {icon}
          <span>{label}</span>
        </div>
        <span className="tabular-nums font-semibold text-text">{formatCurrency(value)}</span>
      </div>
      <div className="h-2 w-full bg-border/50 rounded-full overflow-hidden">
        <div
          className={`h-full rounded-full transition-all duration-500 ${color} ${opacity}`}
          style={{ width: `${widthPct}%` }}
        />
      </div>
    </div>
  )
}

// ── Main Component ──

export default function Finance() {
  const [entries, setEntries] = useStorage<FinanceEntry[]>('financeEntries', DEFAULT_ENTRIES)
  const [netWorth, setNetWorth] = useStorage<number>('netWorth', 280000)
  const [viewingMonth, setViewingMonth] = useState(getCurrentMonthKey())
  const [isEditingNetWorth, setIsEditingNetWorth] = useState(false)
  const [netWorthDraft, setNetWorthDraft] = useState(String(netWorth))

  // Get or create entry for viewing month
  const currentEntry = entries.find((e) => e.month === viewingMonth)

  // Local draft fields for live input (to avoid re-renders while typing)
  const [income, setIncome] = useState(currentEntry?.income ?? 0)
  const [expense, setExpense] = useState(currentEntry?.expense ?? 0)
  const [investment, setInvestment] = useState(currentEntry?.investment ?? 0)

  // Sync local fields when month changes
  useEffect(() => {
    const entry = entries.find((e) => e.month === viewingMonth)
    setIncome(entry?.income ?? 0)
    setExpense(entry?.expense ?? 0)
    setInvestment(entry?.investment ?? 0)
  }, [viewingMonth, entries])

  // Live compute savings
  const savings = income - expense - investment
  const totalAbsolute = income + expense + investment + Math.max(0, savings)

  // Persist updated values
  function persistEntry(
    field: 'income' | 'expense' | 'investment',
    value: number
  ) {
    setEntries((prev) => {
      const exists = prev.find((e) => e.month === viewingMonth)
      if (exists) {
        return prev.map((e) =>
          e.month === viewingMonth ? { ...e, [field]: value } : e
        )
      } else {
        const newEntry: FinanceEntry = {
          id: generateId(),
          month: viewingMonth,
          income: field === 'income' ? value : income,
          expense: field === 'expense' ? value : expense,
          investment: field === 'investment' ? value : investment,
        }
        return [...prev, newEntry]
      }
    })
  }

  function handleIncomeChange(val: number) {
    setIncome(val)
    persistEntry('income', val)
  }
  function handleExpenseChange(val: number) {
    setExpense(val)
    persistEntry('expense', val)
  }
  function handleInvestmentChange(val: number) {
    setInvestment(val)
    persistEntry('investment', val)
  }

  function saveNetWorth() {
    const parsed = Number(netWorthDraft.replace(/[^0-9.-]/g, ''))
    if (!isNaN(parsed)) setNetWorth(parsed)
    setIsEditingNetWorth(false)
  }

  // Monthly history for sparkline-style summary
  const sorted = [...entries].sort((a, b) => a.month.localeCompare(b.month)).slice(-6)

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-semibold text-text">Finance Tracker</h2>
          <p className="text-sm text-text-muted mt-1">
            Monthly income, expenses, investments, and net worth.
          </p>
        </div>
      </div>

      {/* Net Worth Card */}
      <Card className="border-l-2 border-l-accent">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <TrendingUp size={18} className="text-accent" />
            <h3 className="text-xs font-medium uppercase tracking-wide text-text-muted">
              Current Net Worth
            </h3>
          </div>
          {!isEditingNetWorth && (
            <button
              onClick={() => {
                setNetWorthDraft(String(netWorth))
                setIsEditingNetWorth(true)
              }}
              className="p-1.5 text-text-muted hover:text-accent hover:bg-bg rounded-lg transition-colors"
            >
              <Edit3 size={14} />
            </button>
          )}
        </div>

        {isEditingNetWorth ? (
          <div className="mt-3 flex items-center gap-2">
            <span className="text-sm font-medium text-text-muted">₹</span>
            <input
              type="number"
              value={netWorthDraft}
              onChange={(e) => setNetWorthDraft(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && saveNetWorth()}
              autoFocus
              className="flex-1 px-3 py-2 text-lg font-bold tabular-nums bg-bg border border-border rounded-lg text-text focus:outline-none focus:border-accent"
            />
            <button
              onClick={saveNetWorth}
              className="p-2 bg-accent text-white rounded-lg hover:opacity-90 transition-opacity"
            >
              <Check size={16} />
            </button>
          </div>
        ) : (
          <p className="mt-2 text-3xl font-bold tabular-nums text-text">
            {formatCurrency(netWorth)}
          </p>
        )}
      </Card>

      {/* Monthly Input Card */}
      <Card className="space-y-5">
        {/* Month Picker — above inputs */}
        <MonthPicker
          value={viewingMonth}
          onChange={setViewingMonth}
          currentMonth={getCurrentMonthKey()}
        />

        <h3 className="text-xs font-medium uppercase tracking-wide text-text-muted">
          {formatMonthLabel(viewingMonth)} — Monthly Breakdown
        </h3>

        {/* Input Fields */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {[
            {
              label: 'Income',
              value: income,
              onChange: handleIncomeChange,
              icon: <Wallet size={15} className="text-accent" />,
            },
            {
              label: 'Expense',
              value: expense,
              onChange: handleExpenseChange,
              icon: <ShoppingCart size={15} className="text-red-400" />,
            },
            {
              label: 'Investment',
              value: investment,
              onChange: handleInvestmentChange,
              icon: <PiggyBank size={15} className="text-blue-400" />,
            },
          ].map(({ label, value, onChange, icon }) => (
            <div key={label}>
              <label className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-text-muted mb-1.5">
                {icon} {label}
              </label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm font-medium text-text-muted">
                  ₹
                </span>
                <input
                  type="number"
                  min={0}
                  value={value}
                  onChange={(e) => onChange(Math.max(0, Number(e.target.value)))}
                  className="w-full pl-7 pr-3 py-2.5 text-sm font-semibold tabular-nums bg-bg border border-border rounded-lg text-text focus:outline-none focus:border-accent transition-colors"
                />
              </div>
            </div>
          ))}
        </div>

        {/* Live Savings Calculation */}
        <div
          className={`flex items-center justify-between px-4 py-3 rounded-lg border ${
            savings >= 0
              ? 'bg-accent/5 border-accent/30'
              : 'bg-red-400/5 border-red-400/30'
          }`}
        >
          <span className="text-sm font-medium text-text-muted">
            Savings (Income − Expense − Investment)
          </span>
          <span
            className={`text-lg font-bold tabular-nums ${
              savings >= 0 ? 'text-accent' : 'text-red-400'
            }`}
          >
            {formatCurrency(savings)}
          </span>
        </div>

        {/* Bar Breakdown */}
        <div className="pt-4 border-t border-border space-y-4">
          <h4 className="text-[11px] font-semibold uppercase tracking-wide text-text-muted">
            Visual Breakdown
          </h4>

          <BarSegment
            label="Income"
            value={income}
            total={totalAbsolute}
            icon={<Wallet size={13} />}
            opacity="opacity-100"
            color="bg-accent"
          />
          <BarSegment
            label="Expense"
            value={expense}
            total={totalAbsolute}
            icon={<ShoppingCart size={13} />}
            opacity="opacity-70"
            color="bg-red-400"
          />
          <BarSegment
            label="Investment"
            value={investment}
            total={totalAbsolute}
            icon={<PiggyBank size={13} />}
            opacity="opacity-80"
            color="bg-blue-400"
          />
          {savings > 0 && (
            <BarSegment
              label="Savings"
              value={savings}
              total={totalAbsolute}
              icon={<TrendingUp size={13} />}
              opacity="opacity-60"
              color="bg-accent"
            />
          )}
        </div>

        {/* Savings Rate */}
        {income > 0 && (
          <div className="text-right text-xs text-text-muted">
            Savings Rate:{' '}
            <span className="font-semibold text-accent tabular-nums">
              {Math.round((Math.max(0, savings) / income) * 100)}%
            </span>
          </div>
        )}
      </Card>

      {/* Monthly History — Last 6 Months */}
      {sorted.length > 1 && (
        <Card>
          <h3 className="text-xs font-medium uppercase tracking-wide text-text-muted mb-4">
            Last {sorted.length} Months Overview
          </h3>
          <div className="space-y-3">
            {sorted.map((entry) => {
              const entrySavings = entry.income - entry.expense - entry.investment
              const isViewing = entry.month === viewingMonth
              return (
                <button
                  key={entry.month}
                  onClick={() => setViewingMonth(entry.month)}
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg border text-left transition-all duration-150 ${
                    isViewing
                      ? 'border-accent/40 bg-accent/5'
                      : 'border-border hover:border-accent/20 hover:bg-bg'
                  }`}
                >
                  <span className="text-sm font-medium text-text">
                    {formatMonthLabel(entry.month)}
                  </span>
                  <div className="flex items-center gap-4 text-xs tabular-nums">
                    <span className="text-text-muted">
                      In: <span className="font-semibold text-text">{formatCurrency(entry.income)}</span>
                    </span>
                    <span className="text-text-muted">
                      Exp: <span className="font-semibold text-red-400">{formatCurrency(entry.expense)}</span>
                    </span>
                    <span
                      className={`font-bold ${entrySavings >= 0 ? 'text-accent' : 'text-red-400'}`}
                    >
                      Save: {formatCurrency(entrySavings)}
                    </span>
                  </div>
                </button>
              )
            })}
          </div>
        </Card>
      )}
    </div>
  )
}
