import { useState } from 'react'
import { Link, useParams } from 'react-router'
import Layout from '../../components/Layout'
import ReportTable from '../../components/ReportTable'
import useReportData from '../../hooks/useReportData'
import { STATUS } from '../../utils/status'
import { isResigned } from '../../utils/inventory'
import { formatDay } from '../../utils/format'

const col = (heading, key, view) => [heading, (r) => r[key], view]
const link = (base, id, key) => (r) => <Link to={`${base}/${r[id]}`}>{r[key]}</Link>
const sum = (rows) => rows.reduce((s, r) => s + r.quantity, 0)
const MOVES = [col('Date', 'date'), col('Asset tag', 'tag'), col('Model', 'model'), col('Event', 'event'),
  col('Change in stock', 'change'), col('Vendor / employee', 'party'), col('Details', 'details')]
const WHO = [col('Employee ID', 'employeeId'), col('Employee', 'who'), col('Department', 'department')]
const ITEM = [col('Asset tag', 'tag'), col('Model', 'model'), col('Model number', 'modelNumber'), col('Category', 'category'),
  col('Qty', 'quantity'), col('Request', 'requestId'), ['Issued on', (r) => formatDay(r.date)]]
const HELD = [...WHO, ...ITEM]
const RECORDS = [...WHO, col('Employee status', 'employeeStatus'), ...ITEM,
  ['Returned on', (r) => formatDay(r.returnedAt)], ['Asset status', (r) => (r.returnedAt ? 'Returned' : 'With employee')]]

function Page({ title, data, children }) {
  return (
    <Layout>
      <h2>{title}</h2>
      {data.error && <div className="alert-error">{data.error}</div>}
      {data.loading ? <p className="muted">Loading…</p> : children}
    </Layout>
  )
}

export function Assets() {
  const data = useReportData()
  return (
    <Page title="Assets" data={data}>
      <ReportTable rows={data.enriched} fileName="asset-register" filter={{ label: 'Category', get: (r) => r.categoryName }} columns={[
        col('Asset tag', 'tag'), col('Model', 'modelName', link('/super/assets', 'id', 'modelName')), col('Model number', 'modelNumber'),
        col('Category', 'categoryName'), col('Total', 'totalQuantity'), col('Assigned', 'assigned'), col('In stock', 'available'),
        ['Status', (r) => (r.isActive ? 'Active' : 'Removed')],
      ]} />
    </Page>
  )
}

export function AssetView() {
  const { id } = useParams()
  const data = useReportData()
  const asset = data.enriched.find((a) => String(a.id) === id)
  return (
    <Page title={asset?.modelName || 'Asset'} data={data}>
      {asset ? <>
        <p className="muted">{asset.tag}, {asset.categoryName}. {asset.available} in stock, {asset.assigned} assigned, {asset.totalQuantity} total.</p>
        <ReportTable dated rows={data.movements.filter((m) => m.assetId === asset.id)} columns={MOVES} fileName={`${asset.tag}-history`} />
      </> : <p>Asset not found.</p>}
    </Page>
  )
}

export function History() {
  const data = useReportData()
  return (
    <Page title="Asset history" data={data}>
      <ReportTable dated rows={data.movements} columns={MOVES} fileName="asset-history" filter={{ label: 'Event', get: (r) => r.event }} />
    </Page>
  )
}

export function Requests() {
  const data = useReportData()
  return (
    <Page title="Request history" data={data}>
      <ReportTable dated rows={data.requestRows} fileName="requests" filter={{ label: 'Status', get: (r) => STATUS[r.status]?.label }} columns={[
        col('Request', 'id'), col('Date', 'date'), col('Employee', 'who'), col('Department', 'department'), col('Category', 'category'),
        col('Issued model', 'model'), col('Qty', 'quantity'), col('Priority', 'priority'),
        ['Status', (r) => STATUS[r.status]?.label], col('Reason', 'reason'), col('Rejection reason', 'rejectReason'),
      ]} />
    </Page>
  )
}

const TABS = { active: 'Active employees', resigned: 'Resigned employees', assigned: 'Assigned assets', history: 'Assignment history' }

export function Employees() {
  const data = useReportData()
  const [tab, setTab] = useState('active')
  const people = data.users.filter((u) => u.role === 'employee').map((u) => {
    const mine = data.records.filter((r) => r.userId === u.id)
    return { ...u, held: sum(mine.filter((r) => !r.returnedAt)), returned: sum(mine.filter((r) => r.returnedAt)) }
  })
  const groups = { active: people.filter((u) => !isResigned(u)), resigned: people.filter(isResigned), assigned: data.holdings, history: data.records }
  const person = [col('Employee ID', 'employeeId'), col('Employee', 'name', link('/super/employees', 'id', 'name')), col('Department', 'department')]
  const byDepartment = { label: 'Department', get: (r) => r.department }
  const views = {
    active: { columns: [...person, col('Assets held', 'held'), col('Assets returned', 'returned')], fileName: 'active-employees', filter: byDepartment },
    resigned: { columns: [...person, ['Resigned on', (r) => formatDay(r.resignedAt)], col('Assets returned', 'returned'), col('Still held', 'held')],
      fileName: 'resigned-employees', filter: byDepartment },
    assigned: { columns: HELD, fileName: 'assigned-assets', filter: byDepartment, dated: true, downloadLabel: 'Download assigned assets' },
    history: { columns: RECORDS, fileName: 'assignment-history', filter: { label: 'Employee status', get: (r) => r.employeeStatus },
      dated: true, downloadLabel: 'Download assignment history' },
  }
  return (
    <Page title="Employee assets" data={data}>
      <div className="tabs">
        {Object.entries(TABS).map(([key, label]) => (
          <button key={key} type="button" className={`tab${tab === key ? ' active' : ''}`} onClick={() => setTab(key)}>
            {label}<span className="tab-count">{groups[key].length}</span>
          </button>
        ))}
      </div>
      <ReportTable key={tab} rows={groups[tab]} {...views[tab]} />
    </Page>
  )
}

export function EmployeeView() {
  const { id } = useParams()
  const data = useReportData()
  const user = data.users.find((u) => String(u.id) === id)
  return (
    <Page title={user?.name || 'Employee'} data={data}>
      {user && <>
        <p className="muted">{user.employeeId}, {user.department}. {isResigned(user) ? `Resigned on ${formatDay(user.resignedAt)}` : 'Active'}</p>
        <h3>Currently assigned</h3>
        <ReportTable rows={data.holdings.filter((h) => h.userId === user.id)} columns={HELD} fileName={`${user.employeeId}-assigned`} />
        <h3>Full asset history</h3>
        <ReportTable dated rows={data.records.filter((h) => h.userId === user.id)} columns={RECORDS} fileName={`${user.employeeId}-history`} />
      </>}
    </Page>
  )
}

export function Vendors() {
  const data = useReportData()
  const rows = data.vendors.map((v) => {
    const bought = sum(data.purchases.filter((p) => p.vendorId === v.id))
    const returned = sum(data.returns.filter((r) => r.vendorId === v.id))
    return { ...v, bought, returned, kept: bought - returned }
  })
  return (
    <Page title="Vendor summary" data={data}>
      <ReportTable rows={rows} fileName="vendors" columns={[col('Vendor', 'name'), col('Contact', 'contact'), col('Phone', 'phone'),
        col('Units bought', 'bought'), col('Returned', 'returned'), col('Kept', 'kept')]} />
    </Page>
  )
}
