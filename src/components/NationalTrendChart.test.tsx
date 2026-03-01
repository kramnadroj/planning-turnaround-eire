import { render, screen } from '@testing-library/react'
import { describe, it, expect, vi } from 'vitest'
import NationalTrendChart from './NationalTrendChart'
import type { YearlyMedian } from '../lib/process-data'

globalThis.ResizeObserver = vi.fn().mockImplementation(function () {
  return { observe: vi.fn(), unobserve: vi.fn(), disconnect: vi.fn() }
})

const data: YearlyMedian[] = [
  { year: 2020, medianDays: 80, count: 1000 },
  { year: 2021, medianDays: 95, count: 1200 },
]

describe('NationalTrendChart', () => {
  it('renders heading', () => {
    render(<NationalTrendChart data={data} />)
    expect(screen.getByText('National Trend')).toBeInTheDocument()
  })

  it('renders without crashing with empty data', () => {
    render(<NationalTrendChart data={[]} />)
    expect(screen.getByText('National Trend')).toBeInTheDocument()
  })
})
