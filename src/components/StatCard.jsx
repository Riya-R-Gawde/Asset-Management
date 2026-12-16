import { Link } from 'react-router'
import Icon from './Icon'

// A number with an icon. Pass "to" to make the whole card a link.
// tone: blue | green | amber | purple | red
export default function StatCard({ label, value, icon, tone = 'blue', to, hint }) {
  const body = (
    <>
      <div className={`stat-icon tone-${tone}`}><Icon name={icon} size={22} /></div>
      <div>
        <div className="stat-label">{label}</div>
        <div className="stat-value">{value}</div>
        {hint && <div className="stat-hint">{hint}</div>}
      </div>
    </>
  )
  return to
    ? <Link to={to} className="stat-card stat-card-link">{body}</Link>
    : <div className="stat-card">{body}</div>
}
