import { useEffect, useState } from 'react'
import Layout from '../../components/Layout'
import Card from '../../components/Card'
import Pagination from '../../components/Pagination'
import usePagination from '../../hooks/usePagination'
import { useAuth } from '../../context/AuthContext'
import { getAssignmentsForUser, getAssets, getCategories } from '../../services/api'
import { assetTag } from '../../utils/inventory'
import { formatDate } from '../../utils/format'

// Asset history = the assets that were issued to me (one row per handover).
export default function AssetHistory() {
  const { user } = useAuth()
  const [rows, setRows] = useState([])
  const [error, setError] = useState('')
  const pager = usePagination(rows, 10)

  useEffect(() => {
    Promise.all([getAssignmentsForUser(user.id), getAssets(), getCategories()])
      .then(([assignments, assets, categories]) => {
        setRows(assignments.map((a) => {
          const asset = assets.find((x) => x.id === a.assetId)
          return { ...a, asset, categoryName: categories.find((c) => c.id === asset?.categoryId)?.name || '' }
        }).sort((a, b) => b.issuedAt.localeCompare(a.issuedAt)))
      })
      .catch(() => setError('Server not reachable. Is "npm run api" running?'))
  }, [user.id])

  return (
    <Layout>
      <div className="page-head"><h2>Issued Asset Details</h2></div>
      {error && <div className="alert-error">{error}</div>}
      <Card>
        {rows.length === 0 ? <p className="muted empty">No assets issued to you yet</p> : (
          <div className="table-wrap">
            <table>
              <thead><tr><th>Asset</th><th>Category</th><th>Model no.</th><th>Qty</th><th>Issued on</th><th>Returned on</th><th>Request #</th></tr></thead>
              <tbody>
                {pager.pageItems.map((r) => (
                  <tr key={r.id}>
                    <td><strong>{r.asset?.modelName}</strong><div className="muted">{assetTag(r.assetId)}</div></td>
                    <td>{r.categoryName}</td><td>{r.asset?.modelNumber}</td><td>{r.quantity}</td>
                    <td className="nowrap">{formatDate(r.issuedAt)}</td><td className="nowrap">{formatDate(r.returnedAt) || 'With you'}</td><td>{r.requestId}</td>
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
