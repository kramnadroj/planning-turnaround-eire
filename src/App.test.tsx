import { render, screen } from '@testing-library/react'
import { describe, it, expect, vi } from 'vitest'
import App from './App'

vi.mock('./hooks/useData', () => ({
  useData: () => ({ national: null, councils: null, loading: true, error: null }),
}))

vi.mock('react-leaflet', () => ({
  MapContainer: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  TileLayer: () => null,
  GeoJSON: () => null,
}))

globalThis.ResizeObserver = vi.fn().mockImplementation(function () {
  return { observe: vi.fn(), unobserve: vi.fn(), disconnect: vi.fn() }
})

describe('App', () => {
  it('shows loading state initially', () => {
    render(<App />)
    expect(screen.getByText('Loading data…')).toBeInTheDocument()
  })
})
