import { useState } from 'react'
import Card from './Card'
import Button from './Button'
import Pagination from './Pagination'
import usePagination from '../hooks/usePagination'
import { formatDay } from '../utils/format'
import { downloadCsv } from '../utils/csv'

// columns: [heading, (row) => text, optional (row) => screen content]
// filter: { label, get: (row) => value }   dated: adds From / To on row.date
export default function ReportTable({ rows, columns, fileName, filter, dated, downloadLabel = 'Download CSV' }) {
  const [query, setQuery] = useState('')
  const [choice, setChoice] = useState('')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')

  const shown = rows.filter((r) => {
    const day = dated && new Date(r.date).toLocaleDateString('en-CA')
    return columns.some(([, get]) => String(get(r) ?? '').toLowerCase().includes(query.toLowerCase()))
      && (!choice || filter.get(r) === choice) && (!from || day >= from) && (!to || day <= to)
  })
  const pager = usePagination(shown)
  const change = (set) => (e) => { set(e.target.value); pager.setPage(1) }

  return (
    <Card>
      <div className="toolbar report-tools">
        <input aria-label="Search" placeholder="Search" value={query} onChange={change(setQuery)} />
        {filter && (
          <select aria-label={filter.label} value={choice} onChange={change(setChoice)}>
            <option value="">{filter.label}: all</option>
            {[...new Set(rows.map(filter.get))].filter(Boolean).map((v) => <option key={v}>{v}</option>)}
          </select>
        )}
        {dated && <>
          <label>From <input type="date" value={from} onChange={change(setFrom)} /></label>
          <label>To <input type="date" value={to} onChange={change(setTo)} /></label>
        </>}
        <Button text={`${downloadLabel} (${shown.length})`} icon="file" disabled={!shown.length}
          onClick={() => downloadCsv(fileName, columns.map(([h]) => h), shown.map((r) => columns.map(([, get]) => get(r))))} />
      </div>
      <div className="table-wrap"><table>
        <thead><tr>{columns.map(([h]) => <th key={h}>{h}</th>)}</tr></thead>
        <tbody>{pager.pageItems.map((r) => (
          <tr key={r.key ?? r.id}>{columns.map(([h, get, view]) => <td key={h}>{view ? view(r) : h === 'Date' ? formatDay(get(r)) : get(r)}</td>)}</tr>
        ))}</tbody>
      </table></div>
      {!shown.length && <p className="muted">No records match.</p>}
      <Pagination {...pager} />
    </Card>
  )
}
