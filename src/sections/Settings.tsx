export default function SettingsSection() {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-semibold text-text">Settings</h2>
        <p className="text-sm text-text-muted mt-1">
          Dark/light mode toggle and preferences — coming in Step 12.
        </p>
      </div>
      <div className="border border-dashed border-border rounded-card p-10 text-center">
        <p className="text-text-muted text-sm">
          Theme toggle and configuration options will appear here.
        </p>
      </div>
    </div>
  )
}
