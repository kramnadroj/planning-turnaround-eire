import { useEffect, useState } from 'react'
import type { NationalData, CouncilsData } from '../types'

type State = {
  national: NationalData | null
  councils: CouncilsData | null
  loading: boolean
  error: string | null
}

export function useData(): State {
  const [state, setState] = useState<State>({ national: null, councils: null, loading: true, error: null })

  useEffect(() => {
    Promise.all([
      fetch('/data/national.json').then(r => r.json()),
      fetch('/data/councils.json').then(r => r.json()),
    ])
      .then(([national, councils]) => setState({ national, councils, loading: false, error: null }))
      .catch(err => setState(s => ({ ...s, loading: false, error: String(err) })))
  }, [])

  return state
}
