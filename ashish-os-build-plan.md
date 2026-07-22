# Ashish OS — Chrome Extension Build Plan

## 0. Architecture decisions (locked in before you write any code)

| Decision | Choice | Why |
|---|---|---|
| Extension type | **New Tab override** (`chrome_url_overrides.newtab`) | Matches your vision exactly — every new tab becomes the dashboard instead of random browsing |
| Manifest | **Manifest V3** | Required for new Chrome Web Store submissions |
| Framework | **React + TypeScript + Vite** | Fast dev loop, matches your Next.js instincts, easy to eventually port to a real Next.js web app later if you productize it |
| Styling | **Tailwind CSS** | Fastest way to keep a consistent minimalist system without hand-writing CSS per component |
| Storage | **`chrome.storage.local`** | Not `localStorage` — extensions should use the storage API (survives updates, no quota surprises, works across contexts). No login needed for Phase 1. |
| Routing | **In-memory tab state**, not URL routing | It's a single new-tab page, not a multi-page site — a sidebar `activeSection` state var is simpler than react-router |
| State | **React Context + `chrome.storage.local`**, no Redux | You don't have multi-user sync or complex async flows yet — don't over-engineer |

**Phase 1 scope (yours, unchanged):** Dashboard, Daily Tasks, Goal Tracker, Habit Tracker, Learning Tracker, Project Tracker, Reading Tracker, Finance Tracker, Weekly Review. Local storage only. No AI Hub, Focus Mode, Chrome Blocking, or AI Coach yet — those are Phase 2+.

---

## 1. Minimalist UI system (use this everywhere, don't reinvent per-screen)

**Palette** (5 values, define as CSS variables):
- `--bg`: `#FAFAF9` (warm off-white, light mode) / `#111110` (dark mode)
- `--surface`: `#FFFFFF` / `#1A1A19` — card backgrounds
- `--border`: `#E8E6E1` / `#2A2A28` — hairline dividers, no shadows
- `--text`: `#1C1C1A` / `#F2F1ED`
- `--text-muted`: `#8A8780`
- `--accent`: `#3D5A45` (deep sage green — ties to "growth/streaks/leveling up" theme without being the generic terracotta/acid-green AI default)

**Type:**
- Single family: **Inter** for everything (UI + data) — don't mix display/body faces here, this is a personal tool, not a brand site. Weight does the work: 600 for headers, 400 for body, tabular-nums for numbers/streaks so digits don't jiggle.

**Layout rules:**
- Sidebar: fixed 220px, icon + label, no icons-only collapse for MVP
- Cards: 1px border (`--border`), no box-shadow, 12px radius, 20px padding
- Progress bars: 6px height, flat fill, no gradient
- No animation except: 150ms ease opacity/transform on hover and section switch. Nothing else moves.
- Whitespace: generous — this is a dashboard someone opens 20+ times a day, it should feel calm, not busy

**Signature element:** the **streak/XP strip** at the top of the dashboard (🔥 Coding 21 Days, etc.) rendered as small stat chips with a subtle fill-bar underneath each — this is the one place that gets slightly more visual weight, everything else stays quiet.

---

## 2. Folder structure (set this up in step 1, everything else slots in)

```
ashish-os/
├── manifest.json
├── public/
│   └── icons/ (16, 48, 128 png)
├── src/
│   ├── main.tsx
│   ├── App.tsx
│   ├── storage/
│   │   └── useStorage.ts        (chrome.storage.local wrapper hook)
│   ├── components/
│   │   ├── Sidebar.tsx
│   │   ├── Card.tsx
│   │   ├── ProgressBar.tsx
│   │   └── StatChip.tsx
│   ├── sections/
│   │   ├── Dashboard.tsx
│   │   ├── Goals.tsx
│   │   ├── Habits.tsx
│   │   ├── Learning.tsx
│   │   ├── Projects.tsx
│   │   ├── Reading.tsx
│   │   ├── Finance.tsx
│   │   └── WeeklyReview.tsx
│   ├── types.ts                  (shared TS interfaces: Task, Habit, Goal, etc.)
│   └── styles/index.css
└── vite.config.ts
```

---

## 3. Build sequence — copy each prompt into Claude Code (or here) one at a time, in order

Don't skip ahead. Each step should run and render in Chrome before you move to the next — that way you're never debugging three unfinished features at once.

### Step 1 — Scaffold + New Tab override
> "Set up a Vite + React + TypeScript Chrome extension project called Ashish OS. Configure manifest.json (Manifest V3) to override the new tab page with the React app. Add Tailwind CSS. Create the folder structure: src/components, src/sections, src/storage, src/types.ts. Build a minimal App.tsx that just renders 'Ashish OS' centered on screen using the color palette [paste palette above]. Give me the exact build + load-unpacked instructions to test it in Chrome."

### Step 2 — Storage layer
> "Create src/storage/useStorage.ts: a React hook `useStorage<T>(key: string, defaultValue: T)` that reads/writes to chrome.storage.local, returns [value, setValue] like useState, and syncs across tabs using chrome.storage.onChanged. Include a fallback to in-memory state if chrome.storage isn't available (for local dev outside the extension)."

### Step 3 — Shell layout
> "Build the Sidebar.tsx component with these sections: Dashboard, Goals, Habits, Learning, Projects, Reading, Finance, Weekly Review, Settings. Use lucide-react icons. Build App.tsx to manage `activeSection` state and render the matching section component. Apply the minimalist design system: [paste palette, layout rules]. No routing library — just conditional rendering."

### Step 4 — Dashboard (the home screen)
> "Build sections/Dashboard.tsx matching this layout: greeting with time-of-day + name, current top-level goal, today's mission checklist (checkable items, stored via useStorage), a daily progress bar computed from checked/total tasks, a streak strip (StatChip components for Coding/Reading/Gym/Content with day counts and small fill bars), and a rotating quote. Use Card.tsx as the wrapper for each block. Define the Task type in types.ts."

### Step 5 — Goals (hierarchy view)
> "Build sections/Goals.tsx showing a vertical hierarchy of goals from long-term (e.g. 2030) down to this year's milestones, each connected with a simple line/arrow. Data model: Goal { id, year, title, parentId }. Store via useStorage. Include an 'Add Goal' form that lets the user pick a parent goal to nest under."

### Step 6 — Habit tracker
> "Build sections/Habits.tsx: a list of habits, each with a 7-day (or 30-day) grid of filled/unfilled squares representing daily completion, matching a GitHub-contribution-graph style but flat/minimalist (no gradient, single accent color at varying opacity). Clicking today's square toggles it. Compute and display current streak per habit."

### Step 7 — Learning tracker
> "Build sections/Learning.tsx: a list of topics (React, Node, DSA, AI, Finance, English) each with a progress bar and %. Clicking a topic expands it to show four sub-tabs: Notes, Videos, Projects, Revision — each just a simple text list stored via useStorage for now (plain textarea per tab is fine for MVP)."

### Step 8 — Project tracker
> "Build sections/Projects.tsx: cards for each project showing name, % complete (progress bar), and expandable fields for GitHub link, Live URL, Notes, Lessons Learned. Include an 'Add Project' button."

### Step 9 — Reading tracker
> "Build sections/Reading.tsx: cards per book showing title, % or status (Not Started / In Progress / Finished), and expandable Notes / Quotes / Summary / Lessons fields, same pattern as Learning."

### Step 10 — Finance tracker
> "Build sections/Finance.tsx: input fields for Income, Expense, Investment (auto-computes Savings = Income − Expense − Investment), and a running Net Worth field. Show a simple bar or donut breakdown (Income vs Expense vs Investment vs Savings) using a lightweight charting approach — plain CSS bars is fine, don't add a heavy chart library for MVP unless you want trend-over-time later."

### Step 11 — Weekly review
> "Build sections/WeeklyReview.tsx: a form with the fixed questions (What did I learn? What wasted time? What earned money? What should stop? What should continue? Biggest win? Biggest mistake?) that saves one entry per week (keyed by ISO week number) and shows a scrollable list of past entries below."

### Step 12 — Polish pass
> "Review all sections/*.tsx for visual consistency: same Card padding/radius, same heading sizes, same spacing rhythm. Add a dark/light mode toggle in Settings that flips the CSS variables. Add empty states for every section (e.g. Projects with zero projects should show an inviting 'Add your first project' prompt, not a blank white area)."

### Step 13 — Package for Chrome
> "Give me the production build steps (vite build), how to zip the dist folder correctly for Chrome Web Store upload, the required manifest fields I might be missing (icons, name, description, version, permissions — should only need 'storage'), and a checklist for the Chrome Web Store developer listing (screenshots, short/long description, privacy practices disclosure since we use chrome.storage)."

---

## 4. A few real decisions worth locking in now, before you start

- **XP/Life Score system**: worth building from Step 4 onward as a shared `useXP()` hook rather than bolting it on later — every section (habits, projects, learning) will award XP, so the earlier it's centralized the less refactoring later.
- **"Build in public" plan**: since you already want each feature as a GitHub commit + LinkedIn post, commit after every step above (13 natural commit points = 13 natural content posts).
- **Don't build AI Hub / Focus Mode / Chrome Blocking yet** — they need more permissions (`declarativeNetRequest`, `tabs`) and more review scrutiny on the Web Store. Ship Phase 1, get it working daily for you first, then layer those on.
