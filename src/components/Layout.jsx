import { Link, useNavigate } from 'react-router'
import { useAuth } from '../context/AuthContext'
import Button from './Button'

// Top bar (name + Logout) with the page content below it.
export default function Layout({ children }) {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  function handleLogout() {
    logout()
    navigate('/login')
  }

  const home = user.role === 'admin' ? '/admin' : '/employee'

  return (
    <>
      <header className="topbar">
        <nav>
          <strong>IT Asset Management</strong>
          <Link to={home}>Dashboard</Link>
          {user.role === 'admin' && <Link to="/admin/inventory">Inventory</Link>}
        </nav>
        <div className="who">
          <span>{user.name} ({user.role})</span>
          <Button text="Logout" variant="secondary" small onClick={handleLogout} />
        </div>
      </header>
      <main className="page">{children}</main>
    </>
  )
}
