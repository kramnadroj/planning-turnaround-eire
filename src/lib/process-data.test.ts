import { describe, it, expect } from 'vitest'
import {
  calculateMedianDays,
  aggregateNational,
  aggregateByCouncil,
  type RawApplication,
} from './process-data'

describe('calculateMedianDays', () => {
  it('returns middle value for odd-length array', () => {
    expect(calculateMedianDays([1, 3, 5])).toBe(3)
  })

  it('returns average of two middles for even-length array', () => {
    expect(calculateMedianDays([1, 2, 3, 4])).toBe(2.5)
  })

  it('handles unsorted input', () => {
    expect(calculateMedianDays([5, 1, 3])).toBe(3)
  })
})

const DAY = 24 * 60 * 60 * 1000
const jan2020 = new Date('2020-01-01').getTime()
const jan2021 = new Date('2021-01-01').getTime()

const sample: RawApplication[] = [
  { PlanningAuthority: 'Cork County Council', ReceivedDate: jan2020, DecisionDate: jan2020 + 60 * DAY, ApplicationType: 'Permission' },
  { PlanningAuthority: 'Cork County Council', ReceivedDate: jan2020, DecisionDate: jan2020 + 80 * DAY, ApplicationType: 'Permission' },
  { PlanningAuthority: 'Dublin City Council', ReceivedDate: jan2020, DecisionDate: jan2020 + 100 * DAY, ApplicationType: 'Retention' },
]

describe('aggregateNational', () => {
  it('returns one entry per year', () => {
    const result = aggregateNational(sample)
    expect(result).toHaveLength(1)
    expect(result[0].year).toBe(2020)
  })

  it('calculates median across all councils', () => {
    const result = aggregateNational(sample)
    expect(result[0].medianDays).toBe(80)
    expect(result[0].count).toBe(3)
  })

  it('sorts results by year ascending', () => {
    const mixed = [
      ...sample,
      { PlanningAuthority: 'Dublin City Council', ReceivedDate: jan2021, DecisionDate: jan2021 + 50 * DAY, ApplicationType: 'Permission' },
    ]
    const result = aggregateNational(mixed)
    expect(result[0].year).toBe(2020)
    expect(result[1].year).toBe(2021)
  })

  it('excludes applications with negative days', () => {
    const withBad: RawApplication[] = [
      ...sample,
      { PlanningAuthority: 'Cork County Council', ReceivedDate: jan2020 + 10 * DAY, DecisionDate: jan2020, ApplicationType: 'Permission' },
    ]
    expect(aggregateNational(withBad)[0].count).toBe(3)
  })
})

describe('aggregateByCouncil', () => {
  it('keys result by council name', () => {
    const result = aggregateByCouncil(sample)
    expect(Object.keys(result)).toContain('Cork County Council')
    expect(Object.keys(result)).toContain('Dublin City Council')
  })

  it('calculates per-council median correctly', () => {
    const result = aggregateByCouncil(sample)
    expect(result['Cork County Council'][0].medianDays).toBe(70)
    expect(result['Dublin City Council'][0].medianDays).toBe(100)
  })
})
