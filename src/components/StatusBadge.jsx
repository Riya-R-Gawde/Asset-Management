import { STATUS } from '../utils/status'

// Small coloured label for a request status.
export default function StatusBadge({ status }) {
  const info = STATUS[status] || { label: status, badge: '' }
  return <span className={`badge ${info.badge}`}>{info.label}</span>
}
