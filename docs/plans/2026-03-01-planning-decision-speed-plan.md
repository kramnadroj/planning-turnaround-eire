# Planning Decision Speed Visualiser — Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Build a React + TypeScript site that shows whether Irish planning decisions are getting faster or slower, with a national trend line and a per-council map + chart.

**Architecture:** A pre-processing script fetches the ArcGIS API and writes aggregated static JSON to `public/data/`. The React app loads these files at runtime. Shared state (selected council, year range) lives in `App` and flows down as props. The map and chart are linked via `selectedCouncil`.

**Tech Stack:** React 18, TypeScript, Vite, Tailwind CSS v3, Recharts, react-leaflet, Vitest + React Testing Library

---

### Task 1: Bootstrap Project

**Files:**
- Create: all project files under `.worktrees/feature/planning-decision-speed/`

**Step 1: Scaffold Vite + React + TypeScript**

Run from the worktree root (`.worktrees/feature/planning-decision-speed/`):

```bash
npm create vite@latest . -- --template react-ts
```

When prompted about non-empty directory, select **"Ignore files and continue"**.

**Step 2: Install all dependencies**

```bash
npm install
npm install recharts react-leaflet leaflet
npm install -D @types/leaflet tailwindcss postcss autoprefixer
npm install -D vitest jsdom @testing-library/react @testing-library/jest-dom @testing-library/user-event @vitest/ui
npm install -D tsx
```

**Step 3: Configure Tailwind**

```bash
npx tailwindcss init -p
```

Replace the entire contents of `tailwind.config.js`:
```js
/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: { extend: {} },
  plugins: [],
}
```

Replace `src/index.css` entirely with:
```css
@tailwind base;
@tailwind components;
@tailwind utilities;
```

**Step 4: Configure Vitest**

Replace `vite.config.ts` entirely:
```ts
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test-setup.ts'],
    globals: true,
  },
})
```

Create `src/test-setup.ts`:
```ts
import '@testing-library/jest-dom'
```

In `tsconfig.app.json`, add `"types": ["vitest/globals"]` inside `compilerOptions`.

**Step 5: Add scripts to package.json**

Add these entries inside the `scripts` object in `package.json`:
```json
"test": "vitest run",
"test:watch": "vitest",
"fetch-data": "tsx scripts/fetch-data.ts"
```

**Step 6: Clear boilerplate**

Replace `src/App.tsx` entirely:
```tsx
export default function App() {
  return <div className="min-h-screen bg-gray-50 p-8">Hello</div>
}
```

Replace `src/main.tsx` entirely:
```tsx
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
```

**Step 7: Verify dev server starts**

```bash
npm run dev
```

Expected: Vite server starts at `http://localhost:5173`, browser shows "Hello" on a grey background. Stop with Ctrl+C.

**Step 8: Commit**

```bash
git add -A
git commit -m "feat: bootstrap Vite + React + TypeScript project"
```

---

### Task 2: Data Processing Utilities

Pure functions for calculating medians and aggregating API data. No DOM, fully unit-testable.

**Files:**
- Create: `src/lib/process-data.ts`
- Create: `src/lib/process-data.test.ts`

**Step 1: Write the failing tests**

Create `src/lib/process-data.test.ts`:
```ts
import { describe, it, expect } from 'vitest'
import {
  calculateMedianDays,
  aggregateNational,
  aggregateByCouncil,
  type RawApplication,
} from './process-data'

describe('calculateMedianDays', () => {
  it('returns middle value for odd-length array', () => {
    expect(calculateMedianDays([1, 3, 5])).toBe(3)
  })

  it('returns average of two middles for even-length array', () => {
    expect(calculateMedianDays([1, 2, 3, 4])).toBe(2.5)
  })

  it('handles unsorted input', () => {
    expect(calculateMedianDays([5, 1, 3])).toBe(3)
  })
})

const DAY = 24 * 60 * 60 * 1000
const jan2020 = new Date('2020-01-01').getTime()
const jan2021 = new Date('2021-01-01').getTime()

const sample: RawApplication[] = [
  { PlanningAuthority: 'Cork County Council', ReceivedDate: jan2020, DecisionDate: jan2020 + 60 * DAY, ApplicationType: 'Permission' },
  { PlanningAuthority: 'Cork County Council', ReceivedDate: jan2020, DecisionDate: jan2020 + 80 * DAY, ApplicationType: 'Permission' },
  { PlanningAuthority: 'Dublin City Council', ReceivedDate: jan2020, DecisionDate: jan2020 + 100 * DAY, ApplicationType: 'Retention' },
]

describe('aggregateNational', () => {
  it('returns one entry per year', () => {
    const result = aggregateNational(sample)
    expect(result).toHaveLength(1)
    expect(result[0].year).toBe(2020)
  })

  it('calculates median across all councils', () => {
    const result = aggregateNational(sample)
    expect(result[0].medianDays).toBe(80)
    expect(result[0].count).toBe(3)
  })

  it('sorts results by year ascending', () => {
    const mixed = [
      ...sample,
      { PlanningAuthority: 'Dublin City Council', ReceivedDate: jan2021, DecisionDate: jan2021 + 50 * DAY, ApplicationType: 'Permission' },
    ]
    const result = aggregateNational(mixed)
    expect(result[0].year).toBe(2020)
    expect(result[1].year).toBe(2021)
  })

  it('excludes applications with negative days', () => {
    const withBad: RawApplication[] = [
      ...sample,
      { PlanningAuthority: 'Cork County Council', ReceivedDate: jan2020 + 10 * DAY, DecisionDate: jan2020, ApplicationType: 'Permission' },
    ]
    expect(aggregateNational(withBad)[0].count).toBe(3)
  })
})

describe('aggregateByCouncil', () => {
  it('keys result by council name', () => {
    const result = aggregateByCouncil(sample)
    expect(Object.keys(result)).toContain('Cork County Council')
    expect(Object.keys(result)).toContain('Dublin City Council')
  })

  it('calculates per-council median correctly', () => {
    const result = aggregateByCouncil(sample)
    expect(result['Cork County Council'][0].medianDays).toBe(70)
    expect(result['Dublin City Council'][0].medianDays).toBe(100)
  })
})
```

**Step 2: Run to confirm failure**

```bash
npm test
```

Expected: FAIL — "Cannot find module './process-data'"

**Step 3: Write the implementation**

Create `src/lib/process-data.ts`:
```ts
export type RawApplication = {
  PlanningAuthority: string
  ReceivedDate: number    // Unix ms timestamp
  DecisionDate: number    // Unix ms timestamp
  ApplicationType: string
}

export type YearlyMedian = {
  year: number
  medianDays: number
  count: number
}

export type CouncilData = Record<string, YearlyMedian[]>

const DAY_MS = 1000 * 60 * 60 * 24

export function calculateMedianDays(days: number[]): number {
  const sorted = [...days].sort((a, b) => a - b)
  const mid = Math.floor(sorted.length / 2)
  return sorted.length % 2 === 0
    ? (sorted[mid - 1] + sorted[mid]) / 2
    : sorted[mid]
}

export function aggregateNational(applications: RawApplication[]): YearlyMedian[] {
  const byYear = new Map<number, number[]>()

  for (const app of applications) {
    const days = (app.DecisionDate - app.ReceivedDate) / DAY_MS
    if (days < 0) continue
    const year = new Date(app.ReceivedDate).getFullYear()
    if (!byYear.has(year)) byYear.set(year, [])
    byYear.get(year)!.push(days)
  }

  return Array.from(byYear.entries())
    .map(([year, days]) => ({ year, medianDays: calculateMedianDays(days), count: days.length }))
    .sort((a, b) => a.year - b.year)
}

export function aggregateByCouncil(applications: RawApplication[]): CouncilData {
  const byCouncilYear = new Map<string, Map<number, number[]>>()

  for (const app of applications) {
    const days = (app.DecisionDate - app.ReceivedDate) / DAY_MS
    if (days < 0) continue
    const year = new Date(app.ReceivedDate).getFullYear()
    if (!byCouncilYear.has(app.PlanningAuthority)) {
      byCouncilYear.set(app.PlanningAuthority, new Map())
    }
    const yearMap = byCouncilYear.get(app.PlanningAuthority)!
    if (!yearMap.has(year)) yearMap.set(year, [])
    yearMap.get(year)!.push(days)
  }

  const result: CouncilData = {}
  for (const [council, yearMap] of byCouncilYear.entries()) {
    result[council] = Array.from(yearMap.entries())
      .map(([year, days]) => ({ year, medianDays: calculateMedianDays(days), count: days.length }))
      .sort((a, b) => a.year - b.year)
  }
  return result
}
```

**Step 4: Run tests to confirm pass**

```bash
npm test
```

Expected: All tests PASS.

**Step 5: Commit**

```bash
git add src/lib/process-data.ts src/lib/process-data.test.ts
git commit -m "feat: add data processing utilities with tests"
```

---

### Task 3: Shared Types

**Files:**
- Create: `src/types.ts`

**Step 1: Write the types**

Create `src/types.ts`:
```ts
import type { YearlyMedian, CouncilData } from './lib/process-data'

export type NationalData = {
  lastUpdated: string
  data: YearlyMedian[]
}

export type CouncilsData = {
  lastUpdated: string
  councils: CouncilData
}
```

**Step 2: Commit**

```bash
git add src/types.ts
git commit -m "feat: add shared TypeScript types"
```

---

### Task 4: Data Fetch Script

Runs once (and any time you want to refresh data). Writes two small aggregated JSON files.

**Files:**
- Create: `scripts/fetch-data.ts`
- Create: `public/data/.gitkeep`

**Step 1: Create directories**

```bash
mkdir -p scripts public/data
touch public/data/.gitkeep
```

**Step 2: Write the script**

Create `scripts/fetch-data.ts`:
```ts
import { writeFileSync, mkdirSync } from 'fs'
import { aggregateNational, aggregateByCouncil, type RawApplication } from '../src/lib/process-data'

const API = 'https://services.arcgis.com/NzlPQPKn5QF9v2US/arcgis/rest/services/IrishPlanningApplications/FeatureServer/0/query'
const BATCH = 2000

async function fetchBatch(offset: number): Promise<{ rows: RawApplication[]; more: boolean }> {
  const params = new URLSearchParams({
    where: 'DecisionDate IS NOT NULL AND ReceivedDate IS NOT NULL',
    outFields: 'PlanningAuthority,ReceivedDate,DecisionDate,ApplicationType',
    resultOffset: String(offset),
    resultRecordCount: String(BATCH),
    f: 'json',
    orderByFields: 'OBJECTID',
  })

  const res = await fetch(`${API}?${params}`)
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  const json = await res.json() as {
    features: Array<{ attributes: Record<string, unknown> }>
    exceededTransferLimit?: boolean
  }

  const rows: RawApplication[] = json.features
    .map(f => ({
      PlanningAuthority: String(f.attributes.PlanningAuthority ?? ''),
      ReceivedDate: Number(f.attributes.ReceivedDate),
      DecisionDate: Number(f.attributes.DecisionDate),
      ApplicationType: String(f.attributes.ApplicationType ?? 'Unknown'),
    }))
    .filter(a => a.PlanningAuthority && !isNaN(a.ReceivedDate) && !isNaN(a.DecisionDate))

  return { rows, more: json.exceededTransferLimit ?? false }
}

async function fetchAll(): Promise<RawApplication[]> {
  const all: RawApplication[] = []
  let offset = 0
  while (true) {
    process.stdout.write(`  Fetching offset ${offset}...\r`)
    const { rows, more } = await fetchBatch(offset)
    all.push(...rows)
    if (!more) break
    offset += BATCH
  }
  console.log(`\n  Fetched ${all.length} total records.`)
  return all
}

async function main() {
  console.log('Fetching from National Planning Applications API...')
  const applications = await fetchAll()

  const lastUpdated = new Date().toISOString().split('T')[0]

  mkdirSync('public/data', { recursive: true })

  writeFileSync('public/data/national.json', JSON.stringify({
    lastUpdated,
    data: aggregateNational(applications),
  }, null, 2))

  writeFileSync('public/data/councils.json', JSON.stringify({
    lastUpdated,
    councils: aggregateByCouncil(applications),
  }, null, 2))

  console.log('Written public/data/national.json')
  console.log('Written public/data/councils.json')
}

main().catch(err => { console.error(err); process.exit(1) })
```

**Step 3: Run the script**

```bash
npm run fetch-data
```

Expected output (will take several minutes — ~300k+ records):
```
Fetching from National Planning Applications API...
  Fetching offset 0...
  ...
  Fetched XXXXXX total records.
Written public/data/national.json
Written public/data/councils.json
```

**Step 4: Verify output looks reasonable**

```bash
node -e "const d = require('./public/data/national.json'); console.log(d.data.map(r => r.year + ': ' + Math.round(r.medianDays) + ' days').join('\n'))"
```

Expected: A list of years from ~2010 to 2024, each with a median days figure between 30 and 300.

**Step 5: Commit script and generated data**

The JSON files are small (aggregated, not raw) — commit them so the site works without running the script.

```bash
git add scripts/fetch-data.ts public/data/national.json public/data/councils.json public/data/.gitkeep
git commit -m "feat: add data fetch script and initial dataset"
```

---

### Task 5: NationalTrendChart

**Files:**
- Create: `src/components/NationalTrendChart.tsx`
- Create: `src/components/NationalTrendChart.test.tsx`

**Step 1: Write failing tests**

Create `src/components/NationalTrendChart.test.tsx`:
```tsx
import { render, screen } from '@testing-library/react'
import { describe, it, expect, vi } from 'vitest'
import NationalTrendChart from './NationalTrendChart'
import type { YearlyMedian } from '../lib/process-data'

global.ResizeObserver = vi.fn().mockImplementation(() => ({
  observe: vi.fn(), unobserve: vi.fn(), disconnect: vi.fn(),
}))

const data: YearlyMedian[] = [
  { year: 2020, medianDays: 80, count: 1000 },
  { year: 2021, medianDays: 95, count: 1200 },
]

describe('NationalTrendChart', () => {
  it('renders heading', () => {
    render(<NationalTrendChart data={data} />)
    expect(screen.getByText('National Trend')).toBeInTheDocument()
  })

  it('renders without crashing with empty data', () => {
    render(<NationalTrendChart data={[]} />)
    expect(screen.getByText('National Trend')).toBeInTheDocument()
  })
})
```

**Step 2: Run to confirm failure**

```bash
npm test
```

Expected: FAIL — "Cannot find module './NationalTrendChart'"

**Step 3: Implement the component**

Create `src/components/NationalTrendChart.tsx`:
```tsx
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import type { YearlyMedian } from '../lib/process-data'

type Props = { data: YearlyMedian[] }

export default function NationalTrendChart({ data }: Props) {
  return (
    <section className="bg-white rounded-xl shadow p-6">
      <h2 className="text-lg font-semibold text-gray-800 mb-1">National Trend</h2>
      <p className="text-sm text-gray-500 mb-6">Median days from application received to decision, Ireland-wide</p>
      <ResponsiveContainer width="100%" height={280}>
        <LineChart data={data} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
          <XAxis dataKey="year" />
          <YAxis label={{ value: 'Median days', angle: -90, position: 'insideLeft', offset: -5 }} />
          <Tooltip
            formatter={(v: number) => [`${Math.round(v)} days`, 'Median']}
            labelFormatter={(l) => `Year: ${l}`}
          />
          <Line type="monotone" dataKey="medianDays" stroke="#2563eb" strokeWidth={2} dot={{ r: 4 }} activeDot={{ r: 6 }} />
        </LineChart>
      </ResponsiveContainer>
    </section>
  )
}
```

**Step 4: Run tests**

```bash
npm test
```

Expected: All tests PASS.

**Step 5: Commit**

```bash
git add src/components/NationalTrendChart.tsx src/components/NationalTrendChart.test.tsx
git commit -m "feat: add NationalTrendChart component"
```

---

### Task 6: FilterBar

**Files:**
- Create: `src/components/FilterBar.tsx`
- Create: `src/components/FilterBar.test.tsx`

**Step 1: Write failing tests**

Create `src/components/FilterBar.test.tsx`:
```tsx
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, it, expect, vi } from 'vitest'
import FilterBar from './FilterBar'

const years = [2010, 2011, 2012, 2013, 2014]

describe('FilterBar', () => {
  it('renders From and To selects', () => {
    render(<FilterBar years={years} fromYear={2010} toYear={2014} onFromYearChange={vi.fn()} onToYearChange={vi.fn()} />)
    expect(screen.getByLabelText('From')).toBeInTheDocument()
    expect(screen.getByLabelText('To')).toBeInTheDocument()
  })

  it('calls onFromYearChange with a number when changed', async () => {
    const handler = vi.fn()
    render(<FilterBar years={years} fromYear={2010} toYear={2014} onFromYearChange={handler} onToYearChange={vi.fn()} />)
    await userEvent.selectOptions(screen.getByLabelText('From'), '2012')
    expect(handler).toHaveBeenCalledWith(2012)
  })

  it('calls onToYearChange with a number when changed', async () => {
    const handler = vi.fn()
    render(<FilterBar years={years} fromYear={2010} toYear={2014} onFromYearChange={vi.fn()} onToYearChange={handler} />)
    await userEvent.selectOptions(screen.getByLabelText('To'), '2013')
    expect(handler).toHaveBeenCalledWith(2013)
  })
})
```

**Step 2: Run to confirm failure**

```bash
npm test
```

Expected: FAIL — "Cannot find module './FilterBar'"

**Step 3: Implement FilterBar**

Create `src/components/FilterBar.tsx`:
```tsx
type Props = {
  years: number[]
  fromYear: number
  toYear: number
  onFromYearChange: (year: number) => void
  onToYearChange: (year: number) => void
}

export default function FilterBar({ years, fromYear, toYear, onFromYearChange, onToYearChange }: Props) {
  return (
    <div className="bg-white rounded-xl shadow p-4 flex items-center gap-6">
      <span className="text-sm font-medium text-gray-600">Filter by year:</span>
      <div className="flex items-center gap-2">
        <label htmlFor="from-year" className="text-sm text-gray-600">From</label>
        <select
          id="from-year"
          aria-label="From"
          value={fromYear}
          onChange={e => onFromYearChange(Number(e.target.value))}
          className="border border-gray-300 rounded px-2 py-1 text-sm"
        >
          {years.map(y => <option key={y} value={y}>{y}</option>)}
        </select>
      </div>
      <div className="flex items-center gap-2">
        <label htmlFor="to-year" className="text-sm text-gray-600">To</label>
        <select
          id="to-year"
          aria-label="To"
          value={toYear}
          onChange={e => onToYearChange(Number(e.target.value))}
          className="border border-gray-300 rounded px-2 py-1 text-sm"
        >
          {years.map(y => <option key={y} value={y}>{y}</option>)}
        </select>
      </div>
    </div>
  )
}
```

**Step 4: Run tests**

```bash
npm test
```

Expected: All tests PASS.

**Step 5: Commit**

```bash
git add src/components/FilterBar.tsx src/components/FilterBar.test.tsx
git commit -m "feat: add FilterBar component"
```

---

### Task 7: CouncilChart

**Files:**
- Create: `src/components/CouncilChart.tsx`
- Create: `src/components/CouncilChart.test.tsx`

**Step 1: Write failing tests**

Create `src/components/CouncilChart.test.tsx`:
```tsx
import { render, screen } from '@testing-library/react'
import { describe, it, expect, vi } from 'vitest'
import CouncilChart from './CouncilChart'

global.ResizeObserver = vi.fn().mockImplementation(() => ({
  observe: vi.fn(), unobserve: vi.fn(), disconnect: vi.fn(),
}))

const data = [
  { council: 'Cork County Council', medianDays: 75 },
  { council: 'Dublin City Council', medianDays: 110 },
]

describe('CouncilChart', () => {
  it('renders heading', () => {
    render(<CouncilChart data={data} selectedCouncil={null} onSelectCouncil={vi.fn()} />)
    expect(screen.getByText('By Planning Authority')).toBeInTheDocument()
  })

  it('renders without crashing with empty data', () => {
    render(<CouncilChart data={[]} selectedCouncil={null} onSelectCouncil={vi.fn()} />)
    expect(screen.getByText('By Planning Authority')).toBeInTheDocument()
  })
})
```

**Step 2: Run to confirm failure**

```bash
npm test
```

Expected: FAIL — "Cannot find module './CouncilChart'"

**Step 3: Implement CouncilChart**

Create `src/components/CouncilChart.tsx`:
```tsx
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Cell, ResponsiveContainer } from 'recharts'

type CouncilStat = { council: string; medianDays: number }

type Props = {
  data: CouncilStat[]
  selectedCouncil: string | null
  onSelectCouncil: (council: string | null) => void
}

export default function CouncilChart({ data, selectedCouncil, onSelectCouncil }: Props) {
  const sorted = [...data].sort((a, b) => a.medianDays - b.medianDays)

  return (
    <section className="bg-white rounded-xl shadow p-6">
      <h2 className="text-lg font-semibold text-gray-800 mb-4">By Planning Authority</h2>
      <ResponsiveContainer width="100%" height={520}>
        <BarChart
          data={sorted}
          layout="vertical"
          margin={{ top: 5, right: 30, left: 160, bottom: 20 }}
          onClick={e => {
            const name = e?.activePayload?.[0]?.payload?.council ?? null
            onSelectCouncil(name === selectedCouncil ? null : name)
          }}
        >
          <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" horizontal={false} />
          <XAxis type="number" label={{ value: 'Median days', position: 'insideBottom', offset: -10 }} />
          <YAxis type="category" dataKey="council" tick={{ fontSize: 11 }} width={155} />
          <Tooltip formatter={(v: number) => [`${Math.round(v)} days`, 'Median']} />
          <Bar dataKey="medianDays" radius={[0, 4, 4, 0]}>
            {sorted.map(entry => (
              <Cell
                key={entry.council}
                fill={entry.council === selectedCouncil ? '#1d4ed8' : '#60a5fa'}
                cursor="pointer"
              />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </section>
  )
}
```

**Step 4: Run tests**

```bash
npm test
```

Expected: All tests PASS.

**Step 5: Commit**

```bash
git add src/components/CouncilChart.tsx src/components/CouncilChart.test.tsx
git commit -m "feat: add CouncilChart component"
```

---

### Task 8: CouncilMap

Needs Irish local authority boundary GeoJSON to render. The `PlanningAuthority` values from the API must match a property in the GeoJSON.

**Files:**
- Download: `public/data/local-authorities.geojson`
- Create: `src/components/CouncilMap.tsx`
- Create: `src/components/CouncilMap.test.tsx`

**Step 1: Download Irish local authority boundaries**

```bash
curl -L "https://services.arcgis.com/nHpNxz8coM7UCQyf/arcgis/rest/services/Local_Authority_Boundaries/FeatureServer/0/query?where=1%3D1&outFields=*&f=geojson" \
  -o public/data/local-authorities.geojson
```

If that URL doesn't work, download manually from https://data.gov.ie search for "local authority boundaries" and save to `public/data/local-authorities.geojson`.

**Step 2: Find the council name property in the GeoJSON**

```bash
node -e "const d=require('./public/data/local-authorities.geojson'); console.log(JSON.stringify(d.features[0].properties, null, 2))"
```

Look for the property key that contains the council name (e.g. `"Cork County Council"`). It will be something like `COUNTY`, `NAME`, or `LOCAL_AUTHORITY`. Note this value — you will need it in Step 4.

**Step 3: Write failing tests**

Create `src/components/CouncilMap.test.tsx`:
```tsx
import { render, screen } from '@testing-library/react'
import { describe, it, expect, vi } from 'vitest'
import CouncilMap from './CouncilMap'

vi.mock('react-leaflet', () => ({
  MapContainer: ({ children }: { children: React.ReactNode }) => <div data-testid="map">{children}</div>,
  TileLayer: () => null,
  GeoJSON: () => null,
}))

const data = [
  { council: 'Cork County Council', medianDays: 75 },
  { council: 'Dublin City Council', medianDays: 110 },
]

describe('CouncilMap', () => {
  it('renders map container', () => {
    render(<CouncilMap data={data} selectedCouncil={null} onSelectCouncil={vi.fn()} />)
    expect(screen.getByTestId('map')).toBeInTheDocument()
  })

  it('renders heading', () => {
    render(<CouncilMap data={data} selectedCouncil={null} onSelectCouncil={vi.fn()} />)
    expect(screen.getByText('Map View')).toBeInTheDocument()
  })
})
```

**Step 4: Run to confirm failure**

```bash
npm test
```

Expected: FAIL — "Cannot find module './CouncilMap'"

**Step 5: Implement CouncilMap**

Replace `NAME_FIELD` below with the property key you identified in Step 2.

Create `src/components/CouncilMap.tsx`:
```tsx
import { useEffect, useState } from 'react'
import { MapContainer, TileLayer, GeoJSON } from 'react-leaflet'
import type { GeoJsonObject, Feature } from 'geojson'
import type { Layer, LeafletMouseEvent, PathOptions } from 'leaflet'
import 'leaflet/dist/leaflet.css'

// Update this to match the property key in local-authorities.geojson
const NAME_FIELD = 'NAME'

type CouncilStat = { council: string; medianDays: number }

type Props = {
  data: CouncilStat[]
  selectedCouncil: string | null
  onSelectCouncil: (council: string | null) => void
}

function daysToColor(days: number, min: number, max: number): string {
  const t = Math.max(0, Math.min(1, (days - min) / (max - min || 1)))
  const r = Math.round(220 * t)
  const g = Math.round(180 * (1 - t))
  return `rgb(${r + 35}, ${g + 20}, 80)`
}

export default function CouncilMap({ data, selectedCouncil, onSelectCouncil }: Props) {
  const [boundaries, setBoundaries] = useState<GeoJsonObject | null>(null)

  useEffect(() => {
    fetch('/data/local-authorities.geojson').then(r => r.json()).then(setBoundaries).catch(console.error)
  }, [])

  const statsMap = new Map(data.map(d => [d.council, d.medianDays]))
  const days = data.map(d => d.medianDays)
  const min = Math.min(...days)
  const max = Math.max(...days)

  function styleFeature(feature?: Feature): PathOptions {
    const name = feature?.properties?.[NAME_FIELD] ?? ''
    const councilDays = statsMap.get(name)
    return {
      fillColor: councilDays != null ? daysToColor(councilDays, min, max) : '#d1d5db',
      weight: name === selectedCouncil ? 3 : 1,
      color: name === selectedCouncil ? '#1d4ed8' : '#6b7280',
      fillOpacity: 0.75,
    }
  }

  function onEachFeature(feature: Feature, layer: Layer) {
    const name = feature?.properties?.[NAME_FIELD] ?? ''
    const days = statsMap.get(name)
    if (days != null) {
      (layer as { bindTooltip: (s: string) => void }).bindTooltip(`${name}: ${Math.round(days)} days`)
    }
    layer.on({ click: (_e: LeafletMouseEvent) => onSelectCouncil(name === selectedCouncil ? null : name) })
  }

  return (
    <section className="bg-white rounded-xl shadow p-6 flex flex-col">
      <h2 className="text-lg font-semibold text-gray-800 mb-4">Map View</h2>
      <div className="rounded overflow-hidden" style={{ height: 460 }}>
        <MapContainer
          center={[53.1424, -7.6921]}
          zoom={6}
          style={{ height: '100%', width: '100%' }}
          scrollWheelZoom={false}
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          {boundaries && (
            <GeoJSON
              key={selectedCouncil ?? 'none'}
              data={boundaries}
              style={styleFeature}
              onEachFeature={onEachFeature}
            />
          )}
        </MapContainer>
      </div>
      <div className="mt-3 flex items-center gap-3 text-xs text-gray-500">
        <span>Faster</span>
        <div className="h-3 flex-1 rounded" style={{ background: 'linear-gradient(to right, rgb(35,200,80), rgb(255,20,80))' }} />
        <span>Slower</span>
      </div>
    </section>
  )
}
```

**Step 6: Run tests**

```bash
npm test
```

Expected: All tests PASS.

**Step 7: Commit**

```bash
git add src/components/CouncilMap.tsx src/components/CouncilMap.test.tsx public/data/local-authorities.geojson
git commit -m "feat: add CouncilMap choropleth component"
```

---

### Task 9: App Assembly

Wire all components together. Load JSON data. Connect shared state.

**Files:**
- Create: `src/hooks/useData.ts`
- Modify: `src/App.tsx`
- Create: `src/App.test.tsx`

**Step 1: Write the data-loading hook**

Create `src/hooks/useData.ts`:
```ts
import { useEffect, useState } from 'react'
import type { NationalData, CouncilsData } from '../types'

type State = {
  national: NationalData | null
  councils: CouncilsData | null
  loading: boolean
  error: string | null
}

export function useData(): State {
  const [state, setState] = useState<State>({ national: null, councils: null, loading: true, error: null })

  useEffect(() => {
    Promise.all([
      fetch('/data/national.json').then(r => r.json()),
      fetch('/data/councils.json').then(r => r.json()),
    ])
      .then(([national, councils]) => setState({ national, councils, loading: false, error: null }))
      .catch(err => setState(s => ({ ...s, loading: false, error: String(err) })))
  }, [])

  return state
}
```

**Step 2: Write App test**

Create `src/App.test.tsx`:
```tsx
import { render, screen } from '@testing-library/react'
import { describe, it, expect, vi } from 'vitest'
import App from './App'

vi.mock('./hooks/useData', () => ({
  useData: () => ({ national: null, councils: null, loading: true, error: null }),
}))

vi.mock('react-leaflet', () => ({
  MapContainer: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  TileLayer: () => null,
  GeoJSON: () => null,
}))

global.ResizeObserver = vi.fn().mockImplementation(() => ({
  observe: vi.fn(), unobserve: vi.fn(), disconnect: vi.fn(),
}))

describe('App', () => {
  it('shows loading state initially', () => {
    render(<App />)
    expect(screen.getByText('Loading data…')).toBeInTheDocument()
  })
})
```

**Step 3: Run to confirm failure**

```bash
npm test
```

Expected: FAIL — App does not render "Loading data…" yet.

**Step 4: Implement App.tsx**

Replace `src/App.tsx` entirely:
```tsx
import { useState, useMemo } from 'react'
import { useData } from './hooks/useData'
import NationalTrendChart from './components/NationalTrendChart'
import FilterBar from './components/FilterBar'
import CouncilMap from './components/CouncilMap'
import CouncilChart from './components/CouncilChart'

export default function App() {
  const { national, councils, loading, error } = useData()
  const [selectedCouncil, setSelectedCouncil] = useState<string | null>(null)
  const [fromYear, setFromYear] = useState<number | null>(null)
  const [toYear, setToYear] = useState<number | null>(null)

  const years = useMemo(() => national?.data.map(d => d.year) ?? [], [national])
  const activeFrom = fromYear ?? years[0] ?? 2010
  const activeTo = toYear ?? years[years.length - 1] ?? 2024

  const filteredNational = useMemo(
    () => national?.data.filter(d => d.year >= activeFrom && d.year <= activeTo) ?? [],
    [national, activeFrom, activeTo],
  )

  const councilStats = useMemo(() => {
    if (!councils) return []
    return Object.entries(councils.councils)
      .map(([council, data]) => {
        const filtered = data.filter(d => d.year >= activeFrom && d.year <= activeTo)
        if (filtered.length === 0) return null
        const avg = filtered.reduce((sum, d) => sum + d.medianDays, 0) / filtered.length
        return { council, medianDays: Math.round(avg) }
      })
      .filter((d): d is { council: string; medianDays: number } => d !== null)
  }, [councils, activeFrom, activeTo])

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <p className="text-gray-500 text-lg">Loading data…</p>
      </div>
    )
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-8">
        <p className="text-red-600">
          Failed to load data. Run <code className="bg-red-50 px-1 rounded">npm run fetch-data</code> first.
        </p>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-200 px-8 py-5">
        <h1 className="text-2xl font-bold text-gray-900">Irish Planning Decision Speed</h1>
        <p className="text-sm text-gray-500 mt-1">
          Are decisions getting faster or slower? Data from{' '}
          <a
            href="https://data.gov.ie/dataset/national-planning-applications"
            className="underline hover:text-gray-700"
            target="_blank"
            rel="noreferrer"
          >
            data.gov.ie
          </a>
          {national?.lastUpdated ? `, updated ${national.lastUpdated}` : ''}.
        </p>
      </header>

      <main className="max-w-7xl mx-auto px-8 py-8 flex flex-col gap-6">
        <NationalTrendChart data={filteredNational} />

        <FilterBar
          years={years}
          fromYear={activeFrom}
          toYear={activeTo}
          onFromYearChange={y => { setFromYear(y); setToYear(t => (t && t < y ? y : t)) }}
          onToYearChange={y => { setToYear(y); setFromYear(f => (f && f > y ? y : f)) }}
        />

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <CouncilMap
            data={councilStats}
            selectedCouncil={selectedCouncil}
            onSelectCouncil={setSelectedCouncil}
          />
          <CouncilChart
            data={councilStats}
            selectedCouncil={selectedCouncil}
            onSelectCouncil={setSelectedCouncil}
          />
        </div>
      </main>
    </div>
  )
}
```

**Step 5: Run all tests**

```bash
npm test
```

Expected: All tests PASS.

**Step 6: Verify visually in the browser**

```bash
npm run dev
```

Open http://localhost:5173. Verify:
- National trend line chart shows data from 2010 to present
- Year filter selects change the chart and council panels
- Map of Ireland is coloured green → red by council speed
- Ranked bar chart shows councils sorted fastest → slowest
- Clicking a council on the map highlights it in the chart, and vice versa

**Step 7: Update CLAUDE.md**

Replace the contents of `CLAUDE.md` at the repo root:

```markdown
# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

- `npm run dev` — start dev server at http://localhost:5173
- `npm test` — run all tests (Vitest)
- `npm run test:watch` — run tests in watch mode
- `npm run build` — production build to `dist/`
- `npm run fetch-data` — re-fetch and regenerate `public/data/national.json` and `public/data/councils.json` from the ArcGIS API (takes several minutes)

## Architecture

Single-page React + TypeScript app (Vite). No routing, no backend.

**Data flow:** `scripts/fetch-data.ts` queries the [National Planning Applications ArcGIS API](https://data.gov.ie/dataset/national-planning-applications), aggregates to median days-to-decision per council per year, and writes two static JSON files to `public/data/`. These files are committed to the repo and loaded at runtime by `src/hooks/useData.ts`.

**State** lives in `App` (`selectedCouncil`, `fromYear`, `toYear`) and flows down as props. `CouncilMap` and `CouncilChart` share `selectedCouncil` for linked highlighting.

**Key files:**
- `src/lib/process-data.ts` — pure data aggregation functions (fully tested)
- `src/hooks/useData.ts` — loads the two JSON files
- `src/components/` — NationalTrendChart, FilterBar, CouncilMap, CouncilChart
- `scripts/fetch-data.ts` — data refresh script

**Council boundary GeoJSON** is at `public/data/local-authorities.geojson`. The `NAME_FIELD` constant in `CouncilMap.tsx` must match the property key in that file that contains council names matching `PlanningAuthority` values from the API.
```

**Step 8: Commit**

```bash
git add src/App.tsx src/App.test.tsx src/hooks/useData.ts CLAUDE.md
git commit -m "feat: assemble full app with shared state and data loading"
```

---

## Done

All 9 tasks complete. The site should be fully functional at this point. Run `npm run build` to produce a production build in `dist/` ready for static hosting (Vercel, Netlify, GitHub Pages, etc.).
