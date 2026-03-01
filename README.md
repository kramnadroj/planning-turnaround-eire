# Planning Turnaround Éire

A data visualisation of Irish planning decision speeds — are councils getting faster or slower?

![Homepage screenshot](docs/screenshots/homepage.png)

## What it shows

- **National trend** — median days from application received to decision, 2010 to present
- **Map of Ireland** — each council area coloured green (fast) to red (slow)
- **Council ranking** — all 31 planning authorities ranked by median decision time
- **Year filter** — narrow both views to any date range

Click any council on the map or chart to highlight it across both panels.

## Data

All data comes from the [National Planning Applications database](https://data.gov.ie/dataset/national-planning-applications) published by the Department of Housing on data.gov.ie, covering 400,000+ applications since 2010. Updated weekly.

## Running locally

```bash
npm install
npm run dev
```

Open http://localhost:5173.

## Refreshing the data

```bash
npm run fetch-data
```

Fetches the latest applications from the ArcGIS API and regenerates `public/data/national.json` and `public/data/councils.json`. Takes a few minutes.

## Tech

React · TypeScript · Vite · Recharts · React-Leaflet · Tailwind CSS
