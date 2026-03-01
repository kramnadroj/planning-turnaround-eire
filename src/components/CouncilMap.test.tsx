import { render, screen } from '@testing-library/react'
import { describe, it, expect, vi } from 'vitest'
import CouncilMap from './CouncilMap'

vi.mock('react-leaflet', () => ({
  MapContainer: ({ children }: { children: React.ReactNode }) => <div data-testid="map">{children}</div>,
  TileLayer: () => null,
  GeoJSON: () => null,
}))

const data = [
  { council: 'Cork County Council', medianDays: 75 },
  { council: 'Dublin City Council', medianDays: 110 },
]

describe('CouncilMap', () => {
  it('renders map container', () => {
    render(<CouncilMap data={data} selectedCouncil={null} onSelectCouncil={vi.fn()} />)
    expect(screen.getByTestId('map')).toBeInTheDocument()
  })

  it('renders heading', () => {
    render(<CouncilMap data={data} selectedCouncil={null} onSelectCouncil={vi.fn()} />)
    expect(screen.getByText('Map View')).toBeInTheDocument()
  })
})
