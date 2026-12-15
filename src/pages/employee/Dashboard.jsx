import Layout from '../../components/Layout'
import Card from '../../components/Card'
import { useAuth } from '../../context/AuthContext'

// Placeholder: we build the real employee dashboard in the Employee-side days.
export default function EmployeeDashboard() {
  const { user } = useAuth()
  return (
    <Layout>
      <Card>
        <h2>Welcome, {user.name}</h2>
        <p className="muted">Employee dashboard coming soon.</p>
      </Card>
    </Layout>
  )
}
