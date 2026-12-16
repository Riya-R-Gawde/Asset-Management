// One place that knows about request statuses, so every page agrees.
// Order: pending -> seen -> in_progress -> issued OR rejected
export const STATUS = {
  pending: { label: 'Pending', badge: 'badge-pending', icon: 'clock', tone: 'amber' },
  seen: { label: 'Seen', badge: 'badge-seen', icon: 'eye', tone: 'purple' },
  in_progress: { label: 'In progress', badge: 'badge-progress', icon: 'refresh', tone: 'blue' },
  issued: { label: 'Issued', badge: 'badge-ok', icon: 'checkCircle', tone: 'green' },
  rejected: { label: 'Rejected', badge: 'badge-out', icon: 'xCircle', tone: 'red' },
}

// Which status may follow which. Anything not listed here is NOT allowed.
const ALLOWED = {
  pending: ['seen'],
  seen: ['in_progress', 'rejected'],
  in_progress: ['issued', 'rejected'],
  issued: [],   // locked
  rejected: [], // locked
}

export function canMove(from, to) {
  return (ALLOWED[from] || []).includes(to)
}

export function isLocked(status) {
  return status === 'issued' || status === 'rejected'
}

// How urgent a request is. Shown to Admin so they can review the urgent ones first.
export const PRIORITY = {
  low: { label: 'Low', badge: 'badge-low' },
  normal: { label: 'Normal', badge: 'badge-progress' },
  high: { label: 'High', badge: 'badge-pending' },
  urgent: { label: 'Urgent', badge: 'badge-out' },
}
