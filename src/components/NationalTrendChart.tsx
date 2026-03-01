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
            formatter={(v: number | undefined) => [`${Math.round(v ?? 0)} days`, 'Median'] as [string, string]}
            labelFormatter={(l) => `Year: ${l}`}
          />
          <Line type="monotone" dataKey="medianDays" stroke="#2563eb" strokeWidth={2} dot={{ r: 4 }} activeDot={{ r: 6 }} />
        </LineChart>
      </ResponsiveContainer>
    </section>
  )
}
