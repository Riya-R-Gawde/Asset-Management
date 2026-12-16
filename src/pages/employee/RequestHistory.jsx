import { useEffect, useState } from 'react'
import Layout from '../../components/Layout'
import Card from '../../components/Card'
import StatusBadge from '../../components/StatusBadge'
import Pagination from '../../components/Pagination'
import usePagination from '../../hooks/usePagination'
import { useAuth } from '../../context/AuthContext'
import { getRequestsForUser, getCategories, getAssets } from '../../services/api'
import PriorityBadge from '../../components/PriorityBadge'
import { formatDate } from '../../utils/format'

export default function RequestHistory() {
  const { user } = useAuth()
  const [requests, setRequests] = useState([])
  const [categories, setCategories] = useState([])
  const [assets, setAssets] = useState([])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const pager = usePagination(requests, 10)

  useEffect(() => {
    Promise.all([getRequestsForUser(user.id), getCategories(), getAssets()]) // only MY requests
      .then(([r, c, a]) => { setRequests(r); setCategories(c); setAssets(a) })
      .catch(() => setError('Server not reachable. Is "npm run api" running?'))
      .finally(() => setLoading(false))
  }, [user.id])

  const catName = (id) => categories.find((c) => c.id === id)?.name || 'Unknown'
  const modelName = (id) => (id === '' ? 'Any available model' : assets.find((a) => a.id === id)?.modelName || '')

  return (
    <Layout>
      <div className="page-head"><h2>Request history</h2></div>
      {error && <div className="alert-error">{error}</div>}
      <Card>
        {loading ? <p className="muted">Loading...</p> : requests.length === 0 ? <p className="muted empty">No requests yet</p> : (
          <div className="table-wrap">
            <table>
              <thead><tr><th>#</th><th>Item</th><th>Qty</th><th>Priority</th><th>Date</th><th>Status</th><th>Details</th></tr></thead>
              <tbody>
                {pager.pageItems.map((r) => (
                  <tr key={r.id}>
                    <td>{r.id}</td>
                    <td><strong>{catName(r.categoryId)}</strong><span className="sub">{modelName(r.requestedAssetId)}</span></td>
                    <td>{r.quantity}</td><td><PriorityBadge priority={r.priority} /></td>
                    <td className="nowrap">{formatDate(r.createdAt)}</td><td><StatusBadge status={r.status} /></td>
                    <td>
                      {r.status === 'rejected' && <>Reason: {r.rejectReason}</>}
                      {r.status === 'issued' && <>Issued {formatDate(r.issuedAt)}</>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pagination {...pager} />
      </Card>
    </Layout>
  )
}
