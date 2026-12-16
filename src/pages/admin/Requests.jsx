import { useMemo } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import Layout from '../../components/Layout'
import Card from '../../components/Card'
import Icon from '../../components/Icon'
import StatusBadge from '../../components/StatusBadge'
import PriorityBadge from '../../components/PriorityBadge'
import Pagination from '../../components/Pagination'
import useInventoryData from '../../hooks/useInventoryData'
import usePagination from '../../hooks/usePagination'
import { STATUS } from '../../utils/status'
import { formatDate, formatDay } from '../../utils/format'

export default function Requests() {
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const { loading, error, requests, categories, users, assets } = useInventoryData()

  // The status filter and search live in the URL, so dashboard tiles can link here
  const status = STATUS[params.get('status')] ? params.get('status') : 'all'
  const search = params.get('q') || ''

  const userOf = (id) => users.find((u) => u.id === id)
  const catName = (id) => categories.find((c) => c.id === id)?.name || 'Unknown'
  const modelName = (id) => (id === '' ? 'Any model' : assets.find((a) => a.id === id)?.modelName || '')

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase()
    return requests
      .filter((r) => status === 'all' || r.status === status)
      .filter((r) => {
        if (!q) return true
        const u = users.find((x) => x.id === r.userId)
        const c = categories.find((x) => x.id === r.categoryId)
        return [String(r.id), u?.name, u?.employeeId, c?.name, r.reason, assets.find((a) => a.id === r.requestedAssetId)?.modelName].some((t) => (t || '').toLowerCase().includes(q))
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt)) // newest first
  }, [requests, users, categories, assets, status, search])

  const pager = usePagination(rows, 10)

  function setFilter(next) {
    const p = {}
    if (next.status && next.status !== 'all') p.status = next.status
    if (next.q) p.q = next.q
    setParams(p, { replace: true })
    pager.setPage(1)
  }

  return (
    <Layout>
      <div className="page-head">
        <div>
          <h2>Requests</h2>
          <p className="muted">Pending → Seen → In progress → Issued or Rejected</p>
        </div>
      </div>
      {error && <div className="alert-error">{error}</div>}
      {loading && <p className="muted">Loading…</p>}

      {!loading && !error && (
        <>
          <div className="status-tabs">
            <button className={`status-tab${status === 'all' ? ' active' : ''}`} onClick={() => setFilter({ status: 'all', q: search })}>
              All <span className="tab-count">{requests.length}</span>
            </button>
            {Object.entries(STATUS).map(([key, info]) => (
              <button key={key} className={`status-tab${status === key ? ' active' : ''}`} onClick={() => setFilter({ status: key, q: search })}>
                <Icon name={info.icon} size={15} /> {info.label}
                <span className="tab-count">{requests.filter((r) => r.status === key).length}</span>
              </button>
            ))}
          </div>

          <Card>
            <div className="toolbar">
              <div className="search-box">
                <Icon name="search" size={16} />
                <input placeholder="Search by employee, category, model, reason or #…" value={search}
                  onChange={(e) => setFilter({ status, q: e.target.value })} />
              </div>
            </div>

            {rows.length === 0 ? <p className="muted empty">No requests found.</p> : (
              <div className="table-wrap">
                <table>
                  <thead><tr><th>#</th><th>Employee</th><th>Item</th><th>Qty</th><th>Priority</th><th>Needed by</th><th>Requested</th><th>Status</th></tr></thead>
                  <tbody>
                    {pager.pageItems.map((r) => (
                      <tr key={r.id} className="clickable" onClick={() => navigate(`/admin/requests/${r.id}`)}>
                        <td>{r.id}</td>
                        <td><strong>{userOf(r.userId)?.name}</strong><div className="muted">{userOf(r.userId)?.employeeId}</div></td>
                        <td><strong>{catName(r.categoryId)}</strong><span className="sub">{modelName(r.requestedAssetId)}</span></td>
                        <td>{r.quantity}</td>
                        <td><PriorityBadge priority={r.priority} /></td>
                        <td className="nowrap">{r.neededBy ? formatDay(r.neededBy) : <span className="muted">—</span>}</td>
                        <td className="nowrap">{formatDate(r.createdAt)}</td>
                        <td><StatusBadge status={r.status} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            <Pagination {...pager} />
          </Card>
        </>
      )}
    </Layout>
  )
}
