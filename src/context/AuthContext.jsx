import { createContext, useContext, useState } from 'react'

// Context = a shared box any component can read, so we don't pass "user" through every page.
const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  // The function inside useState runs once: it restores the user after a page refresh.
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('user')) // null if nothing saved
    } catch {
      return null
    }
  })

  function login(userFromServer) {
    const { password: _password, ...safeUser } = userFromServer // never keep the password
    setUser(safeUser)
    localStorage.setItem('user', JSON.stringify(safeUser))
  }

  function logout() {
    setUser(null)
    localStorage.removeItem('user')
  }

  return <AuthContext.Provider value={{ user, login, logout }}>{children}</AuthContext.Provider>
}

// A small helper so pages can write: const { user } = useAuth()
export function useAuth() {
  return useContext(AuthContext)
}
