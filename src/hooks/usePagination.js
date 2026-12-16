import { useState } from 'react'

// Splits a list into pages. Pass the result to <Pagination />.
export default function usePagination(items, initialSize = 10) {
  const [page, setPage] = useState(1)
  const [pageSize, setPageSizeState] = useState(initialSize)
  const pages = Math.max(1, Math.ceil(items.length / pageSize))
  const current = Math.min(page, pages) // never past the last page
  const pageItems = items.slice((current - 1) * pageSize, current * pageSize)
  return {
    pageItems, page: current, pages, pageSize, total: items.length, setPage,
    setPageSize: (size) => { setPageSizeState(size); setPage(1) },
  }
}
