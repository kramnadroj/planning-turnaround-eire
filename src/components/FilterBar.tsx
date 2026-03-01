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
