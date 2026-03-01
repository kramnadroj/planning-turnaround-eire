import { useEffect, useState } from 'react'
import { MapContainer, TileLayer, GeoJSON } from 'react-leaflet'
import type { GeoJsonObject, Feature } from 'geojson'
import type { Layer, LeafletMouseEvent, PathOptions } from 'leaflet'
import 'leaflet/dist/leaflet.css'

// NAME_FIELD: the 'council' property added during GeoJSON transformation.
// Values match the planning API exactly, e.g. "Cork County Council", "Dublin City Council".
// Source: housing.gov.ie ArcGIS service (31 local authority boundaries, WGS84),
// transformed to add a 'council' property normalised to match planning API names.
const NAME_FIELD = 'council'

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
