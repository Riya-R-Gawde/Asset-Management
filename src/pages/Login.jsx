import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router'
import { useAuth } from '../context/AuthContext'
import { findUser } from '../services/api'
import { homeFor } from '../utils/roles'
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
  if (user) return <Navigate to={homeFor(user.role)} replace />

  // One-click sign in for demos. Remove before going live.
  async function demoLogin(id) {
    setFormError('')
    setLoading(true)
    try {
      const found = await findUser(id)
      if (!found) return setFormError('Demo user not found. Restart "npm run api".')
      if (found.status === 'resigned') return setFormError('This account is closed')
      login(found)
      navigate(homeFor(found.role))
    } catch {
      setFormError('Server not reachable')
    } finally {
      setLoading(false)
    }
  }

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
      if (found.status === 'resigned') {
        setFormError('This account is closed')
        return
      }
      login(found)
      navigate(homeFor(found.role)) // 3. go by role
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
        <p className="muted">Sign in with your Employee ID</p>

        {formError && <div className="alert-error">{formError}</div>}

        <form onSubmit={handleSubmit} noValidate>
          <FormInput
            label="Employee ID" id="employeeId" value={employeeId}
            onChange={(e) => setEmployeeId(e.target.value)}
            error={errors.employeeId} 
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

        <p className="muted">Or try a demo account</p>
        <div className="actions">
          {[['Employee', 'EMP001'], ['Admin', 'ADM001'], ['Super admin', 'SUP001']].map(([text, id]) => (
            <Button key={id} text={text} variant="secondary" small disabled={loading} onClick={() => demoLogin(id)} />
          ))}
        </div>
      </Card>
    </div>
  )
}
