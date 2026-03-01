import type { YearlyMedian, CouncilData } from './lib/process-data'

export type NationalData = {
  lastUpdated: string
  data: YearlyMedian[]
}

export type CouncilsData = {
  lastUpdated: string
  councils: CouncilData
}
