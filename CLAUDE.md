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

**Council boundary GeoJSON** is at `public/data/local-authorities.geojson`. The `NAME_FIELD` constant in `CouncilMap.tsx` is set to `'council'` — a normalised property added to each GeoJSON feature that exactly matches the `PlanningAuthority` values from the planning API.
