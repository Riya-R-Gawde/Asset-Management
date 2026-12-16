import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import Layout from '../../components/Layout'
import Card from '../../components/Card'
import Button from '../../components/Button'
import Icon from '../../components/Icon'
import StatCard from '../../components/StatCard'
import StatusBadge from '../../components/StatusBadge'
import PriorityBadge from '../../components/PriorityBadge'
import StockBadge from '../../components/StockBadge'
import AddAssetModal from '../../components/AddAssetModal'
import { useAuth } from '../../context/AuthContext'
import useInventoryData from '../../hooks/useInventoryData'
import { summarizeCategories, LOW_STOCK_LIMIT } from '../../utils/inventory'
import { STATUS } from '../../utils/status'
import { formatDate } from '../../utils/format'

function greeting() {
  const h = new Date().getHours()
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'
}

export default function AdminDashboard() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const { loading, error, categories, requests, users, enriched, assets, reload } = useInventoryData()
  const [showAdd, setShowAdd] = useState(false)
  const [notice, setNotice] = useState('')

  const activeAssets = enriched.filter((a) => a.isActive)
  const summary = summarizeCategories(categories, enriched)
  const total = summary.reduce((s, c) => s + c.total, 0)
  const available = summary.reduce((s, c) => s + c.available, 0)
  const assigned = summary.reduce((s, c) => s + c.assigned, 0)
  const countOf = (status) => requests.filter((r) => r.status === status).length
  const lowStock = activeAssets.filter((a) => a.available <= LOW_STOCK_LIMIT).sort((a, b) => a.available - b.available)
  const recent = [...requests].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 6)
  const biggest = Math.max(1, ...summary.map((c) => c.total))

  const userName = (id) => users.find((u) => u.id === id)?.name || 'Unknown'
  const catName = (id) => categories.find((c) => c.id === id)?.name || 'Unknown'
  const modelName = (id) => (id === '' ? 'Any model' : assets.find((a) => a.id === id)?.modelName || '')

  async function handleSaved(asset) {
    setShowAdd(false)
    setNotice(`Added ${asset.totalQuantity} × ${asset.modelName}`)
    await reload()
  }

  return (
    <Layout>
      <div className="page-head">
        <div>
          <h2>{greeting()}, {user.name.split(' ')[0]}</h2>
          <p className="muted">Here is what is happening with your IT assets today.</p>
        </div>
        <Button text="Add new asset" icon="plus" onClick={() => setShowAdd(true)} />
      </div>

      {error && <div className="alert-error">{error}</div>}
      {notice && <div className="alert-success">{notice}</div>}
      {loading && <p className="muted">Loading…</p>}

      {!loading && !error && (
        <>
          {/* Module shortcuts */}
          <div className="grid modules">
            <Link to="/admin/inventory" className="module">
              <div className="stat-icon tone-blue"><Icon name="box" size={24} /></div>
              <h3>Inventory master</h3>
              <p className="muted">{summary.length} categories · {available} in stock · {assigned} assigned</p>
              <span className="module-go">Open inventory <Icon name="chevronRight" size={16} /></span>
            </Link>
            <Link to="/admin/categories" className="module">
              <div className="stat-icon tone-purple"><Icon name="tag" size={24} /></div>
              <h3>Category master</h3>
              <p className="muted">{summary.length} active categories · manage names and groups</p>
              <span className="module-go">Manage categories <Icon name="chevronRight" size={16} /></span>
            </Link>
            <Link to="/admin/requests" className="module">
              <div className="stat-icon tone-amber"><Icon name="inbox" size={24} /></div>
              <h3>Requests</h3>
              <p className="muted">{countOf('pending')} pending · {countOf('in_progress')} in progress</p>
              <span className="module-go">Review requests <Icon name="chevronRight" size={16} /></span>
            </Link>
          </div>

          {/* Stock numbers */}
          <div className="grid">
            <StatCard label="Total assets" value={total} icon="layers" tone="blue" to="/admin/inventory" hint={`${activeAssets.length} models`} />
            <StatCard label="In stock" value={available} icon="box" tone="green" to="/admin/inventory" hint="Ready to hand over" />
            <StatCard label="Assigned" value={assigned} icon="userCheck" tone="purple" to="/admin/inventory" hint="With employees" />
            <StatCard label="Low / out of stock" value={lowStock.length} icon="alert" tone="red" hint={`${LOW_STOCK_LIMIT} or fewer left`} />
          </div>

          {/* Request status tiles */}
          <h3 className="section-title">Requests by status</h3>
          <div className="grid status-grid">
            {Object.entries(STATUS).map(([key, info]) => (
              <StatCard key={key} label={info.label} value={countOf(key)} icon={info.icon} tone={info.tone}
                to={`/admin/requests?status=${key}`} />
            ))}
          </div>

          <div className="two-col">
            <Card>
              <div className="card-head">
                <h3>Stock by category</h3>
                <div className="legend"><span className="dot dot-green" /> In stock <span className="dot dot-blue" /> Assigned</div>
              </div>
              {summary.map((c) => (
                <div key={c.id} className="bar-row" onClick={() => navigate(`/admin/inventory/category/${c.id}`)}>
                  <span className="bar-label">{c.name}</span>
                  <div className="bar-track" style={{ width: `${(c.total / biggest) * 100}%` }}>
                    <div className="bar-green" style={{ width: `${c.total ? (c.available / c.total) * 100 : 0}%` }} />
                    <div className="bar-blue" style={{ width: `${c.total ? (c.assigned / c.total) * 100 : 0}%` }} />
                  </div>
                  <span className="bar-num">{c.available} / {c.total}</span>
                </div>
              ))}
            </Card>

            <Card>
              <div className="card-head"><h3>Stock alerts</h3></div>
              {lowStock.length === 0 ? <p className="muted">All models have enough stock.</p> : (
                <ul className="alert-list">
                  {lowStock.slice(0, 6).map((a) => (
                    <li key={a.id}>
                      <div>
                        <Link to={`/admin/assets/${a.id}`}><strong>{a.modelName}</strong></Link>
                        <div className="muted">{a.categoryName} · {a.available} left</div>
                      </div>
                      <StockBadge available={a.available} />
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          </div>

          <Card>
            <div className="card-head">
              <h3>Recent requests</h3>
              <Link to="/admin/requests">View all →</Link>
            </div>
            <div className="table-wrap">
              <table>
                <thead><tr><th>#</th><th>Employee</th><th>Item</th><th>Qty</th><th>Priority</th><th>Requested</th><th>Status</th></tr></thead>
                <tbody>
                  {recent.map((r) => (
                    <tr key={r.id} className="clickable" onClick={() => navigate(`/admin/requests/${r.id}`)}>
                      <td>{r.id}</td><td>{userName(r.userId)}</td><td><strong>{catName(r.categoryId)}</strong><span className="sub">{modelName(r.requestedAssetId)}</span></td>
                      <td>{r.quantity}</td><td><PriorityBadge priority={r.priority} /></td><td className="nowrap">{formatDate(r.createdAt)}</td><td><StatusBadge status={r.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </>
      )}

      {showAdd && (
        <AddAssetModal categories={categories} assets={enriched} onClose={() => setShowAdd(false)} onSaved={handleSaved} />
      )}
    </Layout>
  )
}
