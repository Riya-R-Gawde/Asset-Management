import { useCallback, useEffect, useMemo, useState } from 'react'
import { getCategories, getAssets, getAssignments, getRequests, getUsers } from '../services/api'
import { enrichAssets } from '../utils/inventory'

// Loads everything an Admin page needs and works out the stock numbers.
// Call reload() after you change something so the screen refreshes.
export default function useInventoryData() {
  const [state, setState] = useState({
    loading: true, error: '', categories: [], assets: [], assignments: [], requests: [], users: [],
  })

  const reload = useCallback(async () => {
    try {
      const [categories, assets, assignments, requests, users] = await Promise.all([
        getCategories(), getAssets(), getAssignments(), getRequests(), getUsers(),
      ])
      setState({ loading: false, error: '', categories, assets, assignments, requests, users })
    } catch {
      setState((s) => ({ ...s, loading: false, error: 'Server not reachable. Is "npm run api" running?' }))
    }
  }, [])

  useEffect(() => {
    reload()
  }, [reload])

  const enriched = useMemo(
    () => enrichAssets(state.assets, state.assignments, state.categories),
    [state.assets, state.assignments, state.categories],
  )

  return { ...state, enriched, reload }
}
