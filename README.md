# Ashish OS 🖥️

> Your personal productivity dashboard — every new tab becomes your command center.

A **Chrome Extension** (Manifest V3) built with React, TypeScript, Vite, and Tailwind CSS that replaces your new tab page with a minimalist productivity dashboard.

## Features (Phase 1)

- 📊 **Dashboard** — Greeting, daily mission checklist, streak tracker
- 🎯 **Goals** — Long-term → yearly → monthly goal hierarchy
- ✅ **Habits** — Daily habit tracking with GitHub-style streak grids
- 📚 **Learning** — Topic progress with notes, videos, projects, revision
- 🗂️ **Projects** — Project cards with progress, links, and notes
- 📖 **Reading** — Book tracker with status, quotes, and summaries
- 💰 **Finance** — Income/expense/investment tracker with breakdowns
- 📝 **Weekly Review** — Structured weekly reflection journal
- ⚙️ **Settings** — Dark/light mode toggle

## Tech Stack

| Layer | Choice |
|-------|--------|
| Extension | Chrome Manifest V3 (New Tab override) |
| Framework | React 19 + TypeScript |
| Build | Vite 6 |
| Styling | Tailwind CSS 3 |
| Storage | `chrome.storage.local` (no login needed) |
| Icons | lucide-react |

## Setup

```bash
# Install dependencies
npm install

# Generate extension icons
node generate-icons.cjs

# Build for Chrome
npm run build
```

## Load in Chrome

1. Navigate to `chrome://extensions/`
2. Enable **Developer mode** (top-right toggle)
3. Click **Load unpacked**
4. Select the `dist/` folder
5. Open a new tab ✨

## Development

```bash
npm run dev
# Opens at http://localhost:5173 with hot reload
# Note: chrome.storage falls back to in-memory in dev mode
```

## Design System

| Token | Light | Dark |
|-------|-------|------|
| Background | `#FAFAF9` | `#111110` |
| Surface | `#FFFFFF` | `#1A1A19` |
| Border | `#E8E6E1` | `#2A2A28` |
| Text | `#1C1C1A` | `#F2F1ED` |
| Muted | `#8A8780` | `#8A8780` |
| Accent | `#3D5A45` (sage green) | `#3D5A45` |

Font: **Inter** (400/500/600/700) with `tabular-nums`.

## Build Progress

- [x] Step 1 — Scaffold + New Tab override
- [x] Step 2 — Storage layer (`useStorage` hook)
- [x] Step 3 — Shell layout (Sidebar + section switching)
- [ ] Step 4 — Dashboard
- [ ] Step 5 — Goals
- [ ] Step 6 — Habits
- [ ] Step 7 — Learning
- [ ] Step 8 — Projects
- [ ] Step 9 — Reading
- [ ] Step 10 — Finance
- [ ] Step 11 — Weekly Review
- [ ] Step 12 — Polish pass
- [ ] Step 13 — Package for Chrome Web Store

## License

Private — personal use.
