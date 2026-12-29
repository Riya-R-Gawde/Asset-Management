import { useState } from 'react'
import Layout from '../../components/Layout'
import Card from '../../components/Card'
import Button from '../../components/Button'
import ConfirmModal from '../../components/ConfirmModal'
import Pagination from '../../components/Pagination'
import usePagination from '../../hooks/usePagination'
import useInventoryData from '../../hooks/useInventoryData'
import { resignEmployee } from '../../services/api'
import { isHeld, isResigned } from '../../utils/inventory'
import { formatDay } from '../../utils/format'

export default function Employees() {
  const { loading, error, users, assignments, assets, reload } = useInventoryData()
  const [tab, setTab] = useState('active')
  const [leaving, setLeaving] = useState(null)
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState('')

  const staff = users.filter((u) => u.role === 'employee')
  const rows = staff.filter((u) => isResigned(u) === (tab === 'resigned'))
  const pager = usePagination(rows, 10)
  const heldBy = (id) => assignments.filter((a) => a.userId === id && isHeld(a))
  const describe = (list) => list.map((a) => `${a.quantity} × ${assets.find((x) => x.id === a.assetId)?.modelName}`).join(', ')

  async function confirm() {
    setBusy(true); setFailed('')
    try {
      await resignEmployee(leaving.id)
    } catch {
      setFailed('Could not finish. Run it again for this employee.')
    }
    await reload()
    setLeaving(null); setBusy(false)
  }

  return (
    <Layout>
      <h2>Employees</h2>
      {(error || failed) && <div className="alert-error">{error || failed}</div>}
      <div className="tabs">
        {['active', 'resigned'].map((key) => (
          <button key={key} type="button" className={`tab${tab === key ? ' active' : ''}`} onClick={() => { setTab(key); pager.setPage(1) }}>
            {key === 'active' ? 'Active' : 'Resigned'}<span className="tab-count">{staff.filter((u) => isResigned(u) === (key === 'resigned')).length}</span>
          </button>
        ))}
      </div>
      <Card>
        {loading ? <p className="muted">Loading…</p> : !rows.length ? <p className="muted">No employees here.</p> : (
          <div className="table-wrap"><table>
            <thead><tr><th>Employee ID</th><th>Employee</th><th>Department</th>
              <th>{tab === 'active' ? 'Assets held' : 'Resigned on'}</th>{tab === 'active' && <th>Action</th>}</tr></thead>
            <tbody>{pager.pageItems.map((u) => (
              <tr key={u.id}>
                <td>{u.employeeId}</td><td>{u.name}</td><td>{u.department}</td>
                <td>{tab === 'active' ? describe(heldBy(u.id)) || 'None' : formatDay(u.resignedAt)}</td>
                {tab === 'active' && <td><Button text="Mark resigned" variant="secondary" small onClick={() => setLeaving(u)} /></td>}
              </tr>
            ))}</tbody>
          </table></div>
        )}
        <Pagination {...pager} />
      </Card>
      {leaving && (
        <ConfirmModal title={`Mark ${leaving.name} as resigned?`} danger busy={busy} confirmText="Assets received, mark resigned"
          message={`${heldBy(leaving.id).length ? `Confirm you have received back: ${describe(heldBy(leaving.id))}.` : 'This employee holds no assets.'} Open requests will be rejected and login will be closed.`}
          onConfirm={confirm} onClose={() => !busy && setLeaving(null)} />
      )}
    </Layout>
  )
}
