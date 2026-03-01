# Planning Decision Speed Visualiser — Design

**Date:** 2026-03-01
**Dataset:** [National Planning Applications](https://data.gov.ie/dataset/national-planning-applications) (ArcGIS REST API, updated weekly, coverage from 2010)

## What We're Building

A single-page React + TypeScript site that answers: *are Irish planning decisions getting faster or slower?*

Two views:
1. **National trend** — median days to decision per year, 2010 to present
2. **Council explorer** — map + chart showing how each planning authority compares, with shared filtering by year range and application type

---

## Data Strategy

A pre-processing script (`scripts/fetch-data.ts`, run with `npx tsx scripts/fetch-data.ts`) queries the ArcGIS REST API in batches, fetching only the fields needed:

- `PlanningAuthority`, `ReceivedDate`, `DecisionDate`, `ApplicationType`

Applications with no `DecisionDate` (pending or withdrawn) are excluded. For each application, **days to decision** is calculated as `DecisionDate - ReceivedDate`. Results are aggregated to **median days per council per year** (median chosen over mean to avoid distortion from extreme outliers).

Two static JSON files are output to `public/data/` and committed to the repo:

- `national.json` — yearly national median
- `councils.json` — yearly median per council

Refreshing data means re-running the script. No backend or runtime API calls required.

---

## Page Layout

```
┌─────────────────────────────────────────┐
│  Header: title + brief explainer        │
├─────────────────────────────────────────┤
│  NATIONAL TREND                         │
│  Line chart — median days to decision   │
│  per year, 2010 → present               │
├─────────────────────────────────────────┤
│  FILTERS (shared, affect both panels)   │
│  [ Year range: 2010 ── 2024 ]           │
│  [ Application type: All ▾ ]            │
├──────────────────┬──────────────────────┤
│  MAP             │  CHART               │
│  Ireland,        │  Councils ranked     │
│  councils        │  by median days,     │
│  coloured by     │  bar chart           │
│  decision speed  │                      │
│  Click council → │ ← highlights here   │
└──────────────────┴──────────────────────┘
```

Map and chart are linked — selecting a council on either highlights it on both. The colour scale on the map runs green (fast) → red (slow). The year range filter drives both the map colours and the chart values.

---

## Components

```
App
├── Header
├── NationalTrendChart      (Recharts LineChart)
├── FilterBar
│   ├── YearRangeSlider
│   └── ApplicationTypeSelect
└── CouncilExplorer
    ├── CouncilMap          (react-leaflet choropleth)
    └── CouncilChart        (Recharts BarChart, sorted by median days)
```

State (selected council, year range, application type) lives in `App` as `useState` and flows down as props. No state management library needed.

---

## Libraries

| Purpose | Library |
|---|---|
| Charts | `recharts` |
| Map | `react-leaflet` |
| Council boundaries | GeoJSON from Tailte Éireann via data.gov.ie, joined to API data via `PlanningAuthority` |
| Styling | Tailwind CSS |
| Data script | Node/TypeScript via `tsx` |

---

## Key Data Fields Used

| Field | Use |
|---|---|
| `PlanningAuthority` | Group by council |
| `ReceivedDate` | Start of decision clock |
| `DecisionDate` | End of decision clock |
| `ApplicationType` | Filter dimension |
