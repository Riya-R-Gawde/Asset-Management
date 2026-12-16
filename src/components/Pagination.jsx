import Icon from './Icon'

// Footer for a table: "Showing 1-10 of 22", page size, Prev / numbers / Next.
// Use together with usePagination():  <Pagination {...pager} />
export default function Pagination({ page, pages, pageSize, total, setPage, setPageSize }) {
  if (total === 0) return null
  const from = (page - 1) * pageSize + 1
  const to = Math.min(page * pageSize, total)

  // Show at most 5 page numbers around the current page
  const start = Math.max(1, Math.min(page - 2, pages - 4))
  const numbers = []
  for (let n = start; n <= Math.min(pages, start + 4); n++) numbers.push(n)

  return (
    <div className="pagination">
      <span className="muted">Showing {from}–{to} of {total}</span>
      <div className="pager">
        <label className="muted" htmlFor="pageSize">Rows</label>
        <select id="pageSize" value={pageSize} onChange={(e) => setPageSize(Number(e.target.value))}>
          {[5, 10, 20, 50].map((n) => <option key={n} value={n}>{n}</option>)}
        </select>
        <button className="page-btn" disabled={page === 1} onClick={() => setPage(page - 1)} aria-label="Previous page">
          <Icon name="chevronLeft" size={16} />
        </button>
        {numbers.map((n) => (
          <button key={n} className={`page-btn${n === page ? ' active' : ''}`} onClick={() => setPage(n)}>{n}</button>
        ))}
        <button className="page-btn" disabled={page === pages} onClick={() => setPage(page + 1)} aria-label="Next page">
          <Icon name="chevronRight" size={16} />
        </button>
      </div>
    </div>
  )
}
