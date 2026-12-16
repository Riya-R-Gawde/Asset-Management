import { stockState } from '../utils/inventory'

const LABEL = { ok: 'In stock', low: 'Low stock', out: 'Out of stock' }
const CLASS = { ok: 'badge-ok', low: 'badge-pending', out: 'badge-out' }

export default function StockBadge({ available }) {
  const s = stockState(available)
  return <span className={`badge ${CLASS[s]}`}>{LABEL[s]}</span>
}
