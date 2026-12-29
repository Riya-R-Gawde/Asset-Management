import { useState } from 'react'
import { NavLink, useNavigate } from 'react-router'
import { useAuth } from '../context/AuthContext'
import { ROLE_NAMES } from '../utils/roles'
import Icon from './Icon'
import { initials } from '../utils/format'

const NAV = {
  admin: [
    { to: '/admin', label: 'Dashboard', icon: 'dashboard', end: true },
    { to: '/admin/inventory', label: 'Inventory master', icon: 'box' },
    { to: '/admin/categories', label: 'Category master', icon: 'tag' },
    { to: '/admin/vendors', label: 'Vendor master', icon: 'users' },
    { to: '/admin/requests', label: 'Requests', icon: 'inbox' },
    { to: '/admin/employees', label: 'Employees', icon: 'userCheck' },
  ],
  employee: [
    { to: '/employee', label: 'Dashboard', icon: 'dashboard', end: true },
    { to: '/employee/new-request', label: 'New request', icon: 'plus' },
    { to: '/employee/requests', label: 'Request history', icon: 'inbox' },
    { to: '/employee/assets', label: 'Issued Asset Details', icon: 'laptop' },
  ],
}

NAV.superadmin = [
  { to: '/super', label: 'Overview', icon: 'dashboard', end: true },
  { to: '/super/assets', label: 'Assets', icon: 'box' },
  { to: '/super/history', label: 'Asset history', icon: 'clock' },
  { to: '/super/requests', label: 'Request history', icon: 'inbox' },
  { to: '/super/employees', label: 'Employee assets', icon: 'userCheck' },
  { to: '/super/vendors', label: 'Vendor summary', icon: 'users' },
]

// Left sidebar + top bar + page content. On phones the sidebar slides in from the left.
export default function Layout({ children }) {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const [today] = useState(() =>
    new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }))

  function handleLogout() {
    logout()
    navigate('/login')
  }


  return (
    <div className="shell">
      {open && <div className="backdrop" onClick={() => setOpen(false)} />}
      <aside className={`sidebar${open ? ' open' : ''}`}>
        <div className="brand"><Icon name="layers" size={22} /> <span>AssetHub</span></div>
        <nav>
          {NAV[user.role].map((item) => (
            <NavLink key={item.to} to={item.to} end={item.end} onClick={() => setOpen(false)}
              className={({ isActive }) => `nav-link${isActive ? ' active' : ''}`}>
              <Icon name={item.icon} /> {item.label}
            </NavLink>
          ))}
        </nav>
        <button className="nav-link logout" onClick={handleLogout}><Icon name="logout" /> Logout</button>
      </aside>

      <div className="main">
        <header className="topbar">
          <button className="icon-btn menu-btn" onClick={() => setOpen(true)} aria-label="Open menu"><Icon name="menu" size={22} /></button>
          <span className="muted topbar-date">{today}</span>
          <div className="who">
            <div className="avatar">{initials(user.name)}</div>
            <div className="who-text">
              <strong>{user.name}</strong>
              <span className="muted">{ROLE_NAMES[user.role]}</span>
            </div>
          </div>
        </header>
        <main className="page">{children}</main>
      </div>
    </div>
  )
}
