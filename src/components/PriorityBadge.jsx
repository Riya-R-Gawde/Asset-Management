import { PRIORITY } from '../utils/status'

export default function PriorityBadge({ priority }) {
  const info = PRIORITY[priority] || PRIORITY.normal
  return <span className={`badge ${info.badge}`}>{info.label}</span>
}
