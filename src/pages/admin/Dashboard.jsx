import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import Layout from '../../components/Layout'
import Card from '../../components/Card'
import { useAuth } from '../../context/AuthContext'
import { getAssets, getRequests } from '../../services/api'

export default function AdminDashboard() {
  const { user } = useAuth()
  const [assets, setAssets] = useState([])
  const [requests, setRequests] = useState([])
  const [error, setError] = useState('')

  // useEffect with [] runs once, when the page first opens: perfect for loading data.
  useEffect(() => {
    async function load() {
      try {
        setAssets(await getAssets())
        setRequests(await getRequests())
      } catch {
        setError('Server not reachable. Is "npm run api" running?')
      }
    }
    load()
  }, [])

  // Numbers calculated from the data
  const totalUnits = assets.reduce((sum, a) => sum + a.quantity, 0)
  const outOfStock = assets.filter((a) => a.quantity === 0).length
  const pending = requests.filter((r) => r.status === 'pending').length

  return (
    <Layout>
      <h2>Admin dashboard</h2>
      <p className="muted">Welcome back, {user.name}.</p>
      {error && <div className="alert-error">{error}</div>}

      <div className="grid">
        <Card><div className="muted">Asset types</div><div className="stat">{assets.length}</div></Card>
        <Card><div className="muted">Units in stock</div><div className="stat">{totalUnits}</div></Card>
        <Card><div className="muted">Out of stock</div><div className="stat">{outOfStock}</div></Card>
        <Card><div className="muted">Pending requests</div><div className="stat">{pending}</div></Card>
      </div>

      <Card>
        <h3>Quick links</h3>
        <Link to="/admin/inventory">Inventory master →</Link>
      </Card>
    </Layout>
  )
}
