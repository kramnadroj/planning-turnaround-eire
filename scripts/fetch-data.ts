import { writeFileSync, mkdirSync } from 'fs'
import { aggregateNational, aggregateByCouncil, type RawApplication } from '../src/lib/process-data'

const API = 'https://services.arcgis.com/NzlPQPKn5QF9v2US/arcgis/rest/services/IrishPlanningApplications/FeatureServer/0/query'
const BATCH = 2000

async function fetchBatch(offset: number): Promise<{ rows: RawApplication[]; more: boolean }> {
  const params = new URLSearchParams({
    where: 'DecisionDate IS NOT NULL AND ReceivedDate IS NOT NULL',
    outFields: 'PlanningAuthority,ReceivedDate,DecisionDate,ApplicationType',
    resultOffset: String(offset),
    resultRecordCount: String(BATCH),
    f: 'json',
    orderByFields: 'OBJECTID',
  })

  const res = await fetch(`${API}?${params}`)
  if (!res.ok) throw new Error(`HTTP ${res.status}`)
  const json = await res.json() as {
    features: Array<{ attributes: Record<string, unknown> }>
    exceededTransferLimit?: boolean
  }

  const rows: RawApplication[] = json.features
    .map(f => ({
      PlanningAuthority: String(f.attributes.PlanningAuthority ?? ''),
      ReceivedDate: Number(f.attributes.ReceivedDate),
      DecisionDate: Number(f.attributes.DecisionDate),
      ApplicationType: String(f.attributes.ApplicationType ?? 'Unknown'),
    }))
    .filter(a => a.PlanningAuthority && !isNaN(a.ReceivedDate) && !isNaN(a.DecisionDate))

  return { rows, more: json.exceededTransferLimit ?? false }
}

async function fetchAll(): Promise<RawApplication[]> {
  const all: RawApplication[] = []
  let offset = 0
  while (true) {
    process.stdout.write(`  Fetching offset ${offset}...\r`)
    const { rows, more } = await fetchBatch(offset)
    all.push(...rows)
    if (!more) break
    offset += BATCH
  }
  console.log(`\n  Fetched ${all.length} total records.`)
  return all
}

async function main() {
  console.log('Fetching from National Planning Applications API...')
  const applications = await fetchAll()

  const lastUpdated = new Date().toISOString().split('T')[0]

  mkdirSync('public/data', { recursive: true })

  writeFileSync('public/data/national.json', JSON.stringify({
    lastUpdated,
    data: aggregateNational(applications),
  }, null, 2))

  writeFileSync('public/data/councils.json', JSON.stringify({
    lastUpdated,
    councils: aggregateByCouncil(applications),
  }, null, 2))

  console.log('Written public/data/national.json')
  console.log('Written public/data/councils.json')
}

main().catch(err => { console.error(err); process.exit(1) })
