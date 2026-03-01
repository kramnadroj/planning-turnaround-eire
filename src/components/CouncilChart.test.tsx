import { render, screen } from '@testing-library/react'
import { describe, it, expect, vi } from 'vitest'
import CouncilChart from './CouncilChart'

globalThis.ResizeObserver = vi.fn().mockImplementation(function () {
  return { observe: vi.fn(), unobserve: vi.fn(), disconnect: vi.fn() }
})

const data = [
  { council: 'Cork County Council', medianDays: 75 },
  { council: 'Dublin City Council', medianDays: 110 },
]

describe('CouncilChart', () => {
  it('renders heading', () => {
    render(<CouncilChart data={data} selectedCouncil={null} onSelectCouncil={vi.fn()} />)
    expect(screen.getByText('By Planning Authority')).toBeInTheDocument()
  })

  it('renders without crashing with empty data', () => {
    render(<CouncilChart data={[]} selectedCouncil={null} onSelectCouncil={vi.fn()} />)
    expect(screen.getByText('By Planning Authority')).toBeInTheDocument()
  })
})
