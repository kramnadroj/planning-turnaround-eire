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
