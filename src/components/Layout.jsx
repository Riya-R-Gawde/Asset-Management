import { useState } from 'react'
import { NavLink, useNavigate } from 'react-router'
import { useAuth } from '../context/AuthContext'
import Icon from './Icon'
import { initials } from '../utils/format'

const NAV = {
  admin: [
    { to: '/admin', label: 'Dashboard', icon: 'dashboard', end: true },
    { to: '/admin/inventory', label: 'Inventory master', icon: 'box' },
    { to: '/admin/categories', label: 'Category master', icon: 'tag' },
    { to: '/admin/requests', label: 'Requests', icon: 'inbox' },
  ],
  employee: [
    { to: '/employee', label: 'Dashboard', icon: 'dashboard', end: true },
    { to: '/employee/new-request', label: 'New request', icon: 'plus' },
    { to: '/employee/requests', label: 'Request history', icon: 'inbox' },
    { to: '/employee/assets', label: 'Issued Asset Details', icon: 'laptop' },
  ],
}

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
              <span className="muted">{user.role === 'admin' ? 'Administrator' : 'Employee'}</span>
            </div>
          </div>
        </header>
        <main className="page">{children}</main>
      </div>
    </div>
  )
}
