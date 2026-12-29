import { Navigate } from 'react-router'
import { homeFor } from '../utils/roles'
import { useAuth } from '../context/AuthContext'

// Wrap a page with this to guard it.
//  - not logged in      -> /login
//  - wrong role         -> that user's own dashboard
// NOTE: this only hides screens. Real security comes from the backend in Week 3.
export default function ProtectedRoute({ role, children }) {
  const { user } = useAuth()
  if (!user) return <Navigate to="/login" replace />
  if (role && user.role !== role) {
    return <Navigate to={homeFor(user.role)} replace />
  }
  return children
}
