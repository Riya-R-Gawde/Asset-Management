import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import Layout from '../../components/Layout'
import Card from '../../components/Card'
import Button from '../../components/Button'
import Icon from '../../components/Icon'
import StatCard from '../../components/StatCard'
import StockBadge from '../../components/StockBadge'
import Pagination from '../../components/Pagination'
import AddAssetModal from '../../components/AddAssetModal'
import useInventoryData from '../../hooks/useInventoryData'
import usePagination from '../../hooks/usePagination'
import { summarizeCategories, stockState } from '../../utils/inventory'
import { formatDay } from '../../utils/format'

export default function Inventory() {
  const navigate = useNavigate()
  const { loading, error, categories, enriched, reload } = useInventoryData()
  const [showAdd, setShowAdd] = useState(false)
  const [notice, setNotice] = useState('')
  const [search, setSearch] = useState('')
  const [catFilter, setCatFilter] = useState('all')
  const [stockFilter, setStockFilter] = useState('all')

  const summary = summarizeCategories(categories, enriched)
  const total = summary.reduce((s, c) => s + c.total, 0)
  const available = summary.reduce((s, c) => s + c.available, 0)
  const assigned = summary.reduce((s, c) => s + c.assigned, 0)

  // Row-wise list of every asset, filtered by the search box and dropdowns
  const rows = useMemo(() => {
    const q = search.trim().toLowerCase()
    return enriched
      .filter((a) => a.isActive)
      .filter((a) => catFilter === 'all' || a.categoryId === Number(catFilter))
      .filter((a) => stockFilter === 'all' || stockState(a.available) === stockFilter)
      .filter((a) => !q || [a.modelName, a.modelNumber, a.tag, a.categoryName].some((t) => t.toLowerCase().includes(q)))
      .sort((a, b) => b.id - a.id) // newest first
  }, [enriched, search, catFilter, stockFilter])

  const pager = usePagination(rows, 10)

  const onFilter = (setter) => (e) => { setter(e.target.value); pager.setPage(1) }

  async function handleSaved(asset) {
    setShowAdd(false)
    setNotice(`Added ${asset.totalQuantity} × ${asset.modelName}`)
    await reload()
  }

  return (
    <Layout>
      <div className="page-head">
        <div>
          <h2>Inventory master</h2>
          <p className="muted">All asset categories, stock and assignments in one place.</p>
        </div>
        <Button text="Add new asset" icon="plus" onClick={() => setShowAdd(true)} />
      </div>

      {error && <div className="alert-error">{error}</div>}
      {notice && <div className="alert-success">{notice}</div>}
      {loading && <p className="muted">Loading…</p>}

      {!loading && !error && (
        <>
          <div className="grid">
            <StatCard label="Categories" value={summary.length} icon="tag" tone="amber" />
            <StatCard label="Total quantity" value={total} icon="layers" tone="blue" />
            <StatCard label="In stock" value={available} icon="box" tone="green" />
            <StatCard label="Assigned" value={assigned} icon="userCheck" tone="purple" />
          </div>

          <Card>
            <div className="card-head">
              <h3>Asset categories</h3>
              <span className="muted">Click an In stock or Assigned count to see the details</span>
            </div>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr><th>Category</th><th>Models</th><th>Total</th><th>In stock</th><th>Assigned</th><th>Status</th></tr>
                </thead>
                <tbody>
                  {summary.map((c) => (
                    <tr key={c.id}>
                      <td><Link to={`/admin/inventory/category/${c.id}`}><strong>{c.name}</strong></Link></td>
                      <td>{c.models}</td>
                      <td>{c.total}</td>
                      <td><Link className="num-link num-green" to={`/admin/inventory/category/${c.id}?tab=available`}>{c.available}</Link></td>
                      <td><Link className="num-link num-blue" to={`/admin/inventory/category/${c.id}?tab=assigned`}>{c.assigned}</Link></td>
                      <td><StockBadge available={c.available} /></td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr><td><strong>Total</strong></td><td>{summary.reduce((s, c) => s + c.models, 0)}</td>
                    <td><strong>{total}</strong></td><td><strong>{available}</strong></td><td><strong>{assigned}</strong></td><td></td></tr>
                </tfoot>
              </table>
            </div>
          </Card>

          <Card>
            <div className="card-head"><h3>All assets</h3></div>
            <div className="toolbar">
              <div className="search-box">
                <Icon name="search" size={16} />
                <input placeholder="Search model, number or tag…" value={search} onChange={onFilter(setSearch)} />
              </div>
              <select value={catFilter} onChange={onFilter(setCatFilter)} aria-label="Filter by category">
                <option value="all">All categories</option>
                {summary.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
              <select value={stockFilter} onChange={onFilter(setStockFilter)} aria-label="Filter by stock">
                <option value="all">Any stock level</option>
                <option value="ok">In stock</option>
                <option value="low">Low stock</option>
                <option value="out">Out of stock</option>
              </select>
            </div>

            {rows.length === 0 ? <p className="muted empty">No assets match your search.</p> : (
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr><th>Tag</th><th>Model</th><th>Category</th><th>Model no.</th><th>Total</th><th>In stock</th><th>Assigned</th><th>Added</th><th>Status</th></tr>
                  </thead>
                  <tbody>
                    {pager.pageItems.map((a) => (
                      <tr key={a.id} className="clickable" onClick={() => navigate(`/admin/assets/${a.id}`)}>
                        <td className="muted nowrap">{a.tag}</td>
                        <td><strong>{a.modelName}</strong></td>
                        <td>{a.categoryName}</td>
                        <td className="nowrap">{a.modelNumber}</td>
                        <td>{a.totalQuantity}</td>
                        <td>{a.available}</td>
                        <td>{a.assigned}</td>
                        <td className="nowrap">{formatDay(a.addedDate)}</td>
                        <td><StockBadge available={a.available} /></td>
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

      {showAdd && (
        <AddAssetModal categories={categories} assets={enriched} onClose={() => setShowAdd(false)} onSaved={handleSaved} />
      )}
    </Layout>
  )
}
