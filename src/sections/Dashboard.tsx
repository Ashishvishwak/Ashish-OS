export default function Dashboard() {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold text-text">Dashboard</h2>
        <p className="text-sm text-text-muted mt-1">
          Your daily command center — coming in Step 4.
        </p>
      </div>
      <div className="border border-dashed border-border rounded-card p-10 text-center">
        <p className="text-text-muted text-sm">
          Greeting, mission checklist, streaks, and progress will appear here.
        </p>
      </div>
    </div>
  )
}
