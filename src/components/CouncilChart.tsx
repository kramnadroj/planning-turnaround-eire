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
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const name = (e as any)?.activePayload?.[0]?.payload?.council ?? null
            onSelectCouncil(name === selectedCouncil ? null : name)
          }}
        >
          <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" horizontal={false} />
          <XAxis type="number" label={{ value: 'Median days', position: 'insideBottom', offset: -10 }} />
          <YAxis type="category" dataKey="council" tick={{ fontSize: 11 }} width={155} />
          <Tooltip formatter={(v: number | undefined) => [`${Math.round(v ?? 0)} days`, 'Median'] as [string, string]} />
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
