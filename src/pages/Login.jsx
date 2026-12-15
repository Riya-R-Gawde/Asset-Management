import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router'
import { useAuth } from '../context/AuthContext'
import { findUser } from '../services/api'
import Card from '../components/Card'
import FormInput from '../components/FormInput'
import Button from '../components/Button'

export default function Login() {
  const { user, login } = useAuth()
  const navigate = useNavigate()

  // State = values React remembers and re-draws the screen when they change.
  const [employeeId, setEmployeeId] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [errors, setErrors] = useState({})       // field errors
  const [formError, setFormError] = useState('') // "Wrong ID or password" etc.
  const [loading, setLoading] = useState(false)

  // Already logged in? Skip the login page.
  if (user) return <Navigate to={user.role === 'admin' ? '/admin' : '/employee'} replace />

  async function handleSubmit(e) {
    e.preventDefault() // stop the browser from reloading the page
    setFormError('')

    // 1. Check both fields are filled
    const newErrors = {}
    if (!employeeId.trim()) newErrors.employeeId = 'Enter your Employee ID'
    if (!password) newErrors.password = 'Enter your password'
    setErrors(newErrors)
    if (Object.keys(newErrors).length > 0) return

    // 2. Ask the server for this user and compare the password
    setLoading(true)
    try {
      const found = await findUser(employeeId.trim())
      if (!found || found.password !== password) {
        setFormError('Wrong ID or password')
        return
      }
      login(found)
      navigate(found.role === 'admin' ? '/admin' : '/employee') // 3. go by role
    } catch {
      setFormError('Server not reachable')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="login-wrap">
      <Card className="login-card">
        <h2>IT Asset Management</h2>
        <p className="muted">Sign in as Employee or Admin</p>

        {formError && <div className="alert-error">{formError}</div>}

        <form onSubmit={handleSubmit} noValidate>
          <FormInput
            label="Employee ID" id="employeeId" value={employeeId}
            onChange={(e) => setEmployeeId(e.target.value)}
            error={errors.employeeId} placeholder="e.g. ADM001"
          />
          <FormInput
            label="Password" id="password" value={password}
            type={showPassword ? 'text' : 'password'}
            onChange={(e) => setPassword(e.target.value)}
            error={errors.password}
          />
          <div className="password-row" style={{ marginBottom: 14 }}>
            <Button
              text={showPassword ? 'Hide password' : 'Show password'}
              variant="secondary" small
              onClick={() => setShowPassword(!showPassword)}
            />
          </div>
          <Button text={loading ? 'Signing in...' : 'Login'} type="submit" disabled={loading} />
        </form>
      </Card>
    </div>
  )
}
