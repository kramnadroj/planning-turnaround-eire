# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

Irish Planning Decision Speed Visualiser — a React + TypeScript single-page application that visualises Irish planning authority decision times.

## Commands

- `npm run dev` — start Vite dev server
- `npm run build` — type-check and build for production
- `npm run lint` — run ESLint
- `npm test` — run all tests once (Vitest)
- `npm run test:watch` — run tests in watch mode
- `npm run fetch-data` — fetch planning data via tsx scripts/fetch-data.ts

### Run a single test file

```bash
npx vitest run src/path/to/file.test.ts
```

## Architecture

- `src/App.tsx` — root component, assembles the page
- `src/index.css` — Tailwind CSS entry point
- `src/test-setup.ts` — Vitest global setup (imports @testing-library/jest-dom)
- `scripts/fetch-data.ts` — data fetch script (run with tsx)

### Key data flow

1. `scripts/fetch-data.ts` fetches Irish planning data and writes to `public/data/`
2. `App.tsx` loads data at runtime and passes it to chart/map components
3. Recharts powers time-series charts; React-Leaflet powers the map

## Stack

- Vite + React + TypeScript
- Tailwind CSS v3
- Recharts (charts), React-Leaflet / Leaflet (map)
- Vitest + Testing Library (tests)
