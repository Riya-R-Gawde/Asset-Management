import { Link } from 'react-router'
import Layout from '../../components/Layout'
import Card from '../../components/Card'
import StatCard from '../../components/StatCard'
import useReportData from '../../hooks/useReportData'
import { STATUS } from '../../utils/status'
import { summarizeCategories, stockState } from '../../utils/inventory'

const COLORS = { amber: '#f59e0b', purple: '#8b5cf6', blue: '#3b82f6', green: '#22c55e', red: '#ef4444' }
const sum = (rows, key) => rows.reduce((s, r) => s + r[key], 0)

// Horizontal bars: items = [label, value]
function Bars({ items }) {
  const max = Math.max(1, ...items.map(([, v]) => v))
  if (!items.length) return <p className="muted">No data yet.</p>
  return items.map(([label, v]) => (
    <div key={label} className="hbar"><span>{label}</span><div><i style={{ width: `${(v / max) * 100}%` }} /></div><b>{v}</b></div>
  ))
}

export default function Overview() {
  const { loading, error, enriched, categories, requestRows, holdings } = useReportData()
  const active = enriched.filter((a) => a.isActive)
  const open = requestRows.filter((r) => !['issued', 'rejected'].includes(r.status))
  const low = active.filter((a) => stockState(a.available) !== 'ok')

  const month = (iso) => new Date(iso).toLocaleDateString('en-CA').slice(0, 7)
  const now = new Date()
  const months = [5, 4, 3, 2, 1, 0].map((back) => {
    const d = new Date(now.getFullYear(), now.getMonth() - back, 1)
    const key = month(d)
    return { key, name: d.toLocaleDateString('en-GB', { month: 'short' }),
      raised: requestRows.filter((r) => month(r.date) === key).length,
      issued: requestRows.filter((r) => r.issuedAt && month(r.issuedAt) === key).length }
  })
  const peak = Math.max(1, ...months.flatMap((m) => [m.raised, m.issued]))

  const statuses = Object.entries(STATUS).map(([key, s]) => ({ ...s, n: requestRows.filter((r) => r.status === key).length }))
  let angle = 0
  const slices = statuses.map((s) => {
    const start = angle
    angle += (s.n / (requestRows.length || 1)) * 360
    return `${COLORS[s.tone]} ${start}deg ${angle}deg`
  })

  const departments = {}
  holdings.forEach((h) => { departments[h.department] = (departments[h.department] || 0) + h.quantity })

  return (
    <Layout>
      <h2>Overview</h2>
      {error && <div className="alert-error">{error}</div>}
      {loading ? <p className="muted">Loading…</p> : <>
        <div className="grid">
          <StatCard label="Total units" value={sum(active, 'totalQuantity')} icon="layers" to="/super/assets" />
          <StatCard label="Assigned" value={sum(active, 'assigned')} icon="userCheck" tone="purple" to="/super/employees" />
          <StatCard label="In stock" value={sum(active, 'available')} icon="box" tone="green" to="/super/assets" />
          <StatCard label="Open requests" value={open.length} icon="inbox" tone="amber" to="/super/requests" />
        </div>
        <div className="two-col">
          <Card>
            <h3>Requests, last 6 months</h3>
            <div className="columns">{months.map((m) => (
              <div key={m.key}>
                <div>{['raised', 'issued'].map((k) => <i key={k} className={k} title={`${m[k]} ${k}`} style={{ height: `${(m[k] / peak) * 100}%` }}><b>{m[k] || ''}</b></i>)}</div>
                <span>{m.name}</span>
              </div>
            ))}</div>
            <p className="legend"><span className="dot dot-blue" /> Raised <span className="dot dot-green" /> Issued</p>
          </Card>
          <Card>
            <h3>Request status</h3>
            <div className="donut-row">
              <div className="donut" role="img" aria-label="Requests by status" style={{ background: requestRows.length ? `conic-gradient(${slices.join(',')})` : '#e2e8f0' }} />
              <ul>{statuses.map((s) => <li key={s.label}><span className="dot" style={{ background: COLORS[s.tone] }} /> {s.label}: {s.n}</li>)}</ul>
            </div>
          </Card>
          <Card><h3>Units by category</h3><Bars items={summarizeCategories(categories, enriched).map((c) => [c.name, c.total])} /></Card>
          <Card><h3>Assigned by department</h3><Bars items={Object.entries(departments).sort((a, b) => b[1] - a[1])} /></Card>
          <Card>
            <h3>Low or out of stock ({low.length})</h3>
            <ul>{low.slice(0, 6).map((a) => <li key={a.id}><Link to={`/super/assets/${a.id}`}>{a.modelName}</Link>: {a.available} left</li>)}</ul>
            {low.length > 6 && <Link to="/super/assets">See all assets</Link>}
          </Card>
          <Card>
            <h3>Longest waiting requests</h3>
            {!open.length && <p className="muted">Nothing is waiting.</p>}
            <ul>{open.slice(-5).reverse().map((r) => <li key={r.id}>#{r.id} {r.who}, {r.category}: {Math.max(0, Math.floor((now - new Date(r.date)) / 864e5))} days</li>)}</ul>
          </Card>
        </div>
      </>}
    </Layout>
  )
}
