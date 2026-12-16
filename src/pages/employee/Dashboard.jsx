import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import Layout from '../../components/Layout'
import Card from '../../components/Card'
import Button from '../../components/Button'
import StatCard from '../../components/StatCard'
import StatusBadge from '../../components/StatusBadge'
import { useAuth } from '../../context/AuthContext'
import { getRequestsForUser, getCategories, getAssets } from '../../services/api'
import { formatDate } from '../../utils/format'

export default function EmployeeDashboard() {
  const { user } = useAuth()
  const [requests, setRequests] = useState([])
  const [categories, setCategories] = useState([])
  const [assets, setAssets] = useState([])
  const [error, setError] = useState('')

  useEffect(() => {
    Promise.all([getRequestsForUser(user.id), getCategories(), getAssets()])
      .then(([r, c, a]) => { setRequests(r); setCategories(c); setAssets(a) })
      .catch(() => setError('Server not reachable. Is "npm run api" running?'))
  }, [user.id])

  // "Pending" = still waiting (pending, seen or in progress)
  const waiting = requests.filter((r) => ['pending', 'seen', 'in_progress'].includes(r.status)).length
  const issued = requests.filter((r) => r.status === 'issued').length
  const rejected = requests.filter((r) => r.status === 'rejected').length
  const catName = (id) => categories.find((c) => c.id === id)?.name || 'Unknown'
  const modelName = (id) => (id === '' ? 'Any available model' : assets.find((a) => a.id === id)?.modelName || '')

  return (
    <Layout>
      <div className="page-head">
        <div>
          <h2>Welcome, {user.name.split(' ')[0]}</h2>
          <p className="muted">Request IT assets and track them here.</p>
        </div>
        <Link to="/employee/new-request"><Button text="New request" icon="plus" /></Link>
      </div>
      {error && <div className="alert-error">{error}</div>}

      <div className="grid">
        <StatCard label="Pending" value={waiting} icon="clock" tone="amber" to="/employee/requests" />
        <StatCard label="Issued" value={issued} icon="checkCircle" tone="green" to="/employee/assets" />
        <StatCard label="Rejected" value={rejected} icon="xCircle" tone="red" to="/employee/requests" />
      </div>

      <Card>
        <div className="card-head"><h3>Latest requests</h3><Link to="/employee/requests">View all →</Link></div>
        {requests.length === 0 ? <p className="muted empty">No requests yet</p> : (
          <div className="table-wrap">
            <table>
              <thead><tr><th>#</th><th>Item</th><th>Qty</th><th>Date</th><th>Status</th></tr></thead>
              <tbody>
                {requests.slice(0, 5).map((r) => (
                  <tr key={r.id}><td>{r.id}</td><td><strong>{catName(r.categoryId)}</strong><span className="sub">{modelName(r.requestedAssetId)}</span></td><td>{r.quantity}</td>
                    <td className="nowrap">{formatDate(r.createdAt)}</td><td><StatusBadge status={r.status} /></td></tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </Layout>
  )
}
