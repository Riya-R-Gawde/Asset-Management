import { Link, useNavigate, useParams, useSearchParams } from 'react-router'
import Layout from '../../components/Layout'
import Card from '../../components/Card'
import Icon from '../../components/Icon'
import StatCard from '../../components/StatCard'
import StockBadge from '../../components/StockBadge'
import Pagination from '../../components/Pagination'
import useInventoryData from '../../hooks/useInventoryData'
import usePagination from '../../hooks/usePagination'
import { assetTag, isHeld } from '../../utils/inventory'
import { formatDate, formatDay } from '../../utils/format'

// Opened from the Inventory master when you click a category, an In stock count or an Assigned count.
export default function CategoryDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [params, setParams] = useSearchParams()
  const tab = ['available', 'assigned', 'all'].includes(params.get('tab')) ? params.get('tab') : 'available'
  const { loading, error, categories, enriched, assignments, users } = useInventoryData()

  const category = categories.find((c) => String(c.id) === id)
  const models = enriched.filter((a) => String(a.categoryId) === id && a.isActive)
  const total = models.reduce((s, a) => s + a.totalQuantity, 0)
  const assigned = models.reduce((s, a) => s + a.assigned, 0)

  // Assignment rows with employee + model joined in
  const assignedRows = assignments
    .filter((a) => isHeld(a) && models.some((m) => m.id === a.assetId))
    .map((a) => ({ ...a, asset: models.find((m) => m.id === a.assetId), employee: users.find((u) => u.id === a.userId) }))
    .sort((a, b) => b.issuedAt.localeCompare(a.issuedAt))

  const availableRows = models.filter((a) => a.available > 0)
  const list = tab === 'available' ? availableRows : tab === 'assigned' ? assignedRows : models
  const pager = usePagination(list, 10)

  const switchTab = (t) => { setParams({ tab: t }); pager.setPage(1) }

  if (!loading && !error && !category) {
    return <Layout><div className="alert-error">Category not found.</div><Link to="/admin/inventory">← Back to inventory</Link></Layout>
  }

  return (
    <Layout>
      <p><Link to="/admin/inventory" className="back-link"><Icon name="arrowLeft" size={16} /> Inventory master</Link></p>
      {error && <div className="alert-error">{error}</div>}
      {loading && <p className="muted">Loading…</p>}

      {category && (
        <>
          <div className="page-head"><h2>{category.name}</h2></div>
          <div className="grid">
            <StatCard label="Models" value={models.length} icon="tag" tone="amber" />
            <StatCard label="Total quantity" value={total} icon="layers" tone="blue" />
            <StatCard label="In stock" value={total - assigned} icon="box" tone="green" />
            <StatCard label="Assigned" value={assigned} icon="userCheck" tone="purple" />
          </div>

          <Card>
            <div className="tabs">
              <button className={`tab${tab === 'available' ? ' active' : ''}`} onClick={() => switchTab('available')}>
                In stock <span className="tab-count">{total - assigned}</span>
              </button>
              <button className={`tab${tab === 'assigned' ? ' active' : ''}`} onClick={() => switchTab('assigned')}>
                Assigned <span className="tab-count">{assigned}</span>
              </button>
              <button className={`tab${tab === 'all' ? ' active' : ''}`} onClick={() => switchTab('all')}>
                All models <span className="tab-count">{models.length}</span>
              </button>
            </div>

            {list.length === 0 ? (
              <p className="muted empty">{tab === 'available' ? 'Nothing in stock in this category.' : tab === 'assigned' ? 'Nothing has been assigned yet.' : 'No models yet.'}</p>
            ) : (
              <div className="table-wrap">
                {tab === 'assigned' ? (
                  <table>
                    <thead><tr><th>Employee</th><th>Department</th><th>Asset</th><th>Model no.</th><th>Qty</th><th>Request</th><th>Issued on</th></tr></thead>
                    <tbody>
                      {pager.pageItems.map((r) => (
                        <tr key={r.id} className="clickable" onClick={() => navigate(`/admin/assets/${r.assetId}`)}>
                          <td><strong>{r.employee?.name}</strong><div className="muted">{r.employee?.employeeId}</div></td>
                          <td>{r.employee?.department}</td>
                          <td>{r.asset?.modelName}<div className="muted">{assetTag(r.assetId)}</div></td>
                          <td>{r.asset?.modelNumber}</td>
                          <td>{r.quantity}</td>
                          <td><Link to={`/admin/requests/${r.requestId}`} onClick={(e) => e.stopPropagation()}>#{r.requestId}</Link></td>
                          <td className="nowrap">{formatDate(r.issuedAt)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : (
                  <table>
                    <thead><tr><th>Tag</th><th>Model</th><th>Model no.</th><th>Total</th><th>In stock</th><th>Assigned</th><th>Added</th><th>Status</th></tr></thead>
                    <tbody>
                      {pager.pageItems.map((a) => (
                        <tr key={a.id} className="clickable" onClick={() => navigate(`/admin/assets/${a.id}`)}>
                          <td className="muted nowrap">{a.tag}</td><td><strong>{a.modelName}</strong></td><td>{a.modelNumber}</td>
                          <td>{a.totalQuantity}</td><td>{a.available}</td><td>{a.assigned}</td>
                          <td className="nowrap">{formatDay(a.addedDate)}</td><td><StockBadge available={a.available} /></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            )}
            <Pagination {...pager} />
          </Card>
        </>
      )}
    </Layout>
  )
}
