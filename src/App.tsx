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

  const currentYear = new Date().getFullYear()
  const years = useMemo(
    () => national?.data.map(d => d.year).filter(y => y >= 2010 && y < currentYear) ?? [],
    [national, currentYear],
  )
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
