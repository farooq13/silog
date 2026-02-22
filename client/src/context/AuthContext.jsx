import { createContext, useContext, useState, useEffect, useCallback } from 'react'
import { authApi } from '@/api/auth'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [isLoading, setIsLoading] = useState(true)

  // Bootstrap: check for existing tokens on mount
  useEffect(() => {
    const token = localStorage.getItem('silog_access')
    if (token) {
      authApi.getMe()
        .then(({ data }) => setUser(data))
        .catch(() => {
          localStorage.removeItem('silog_access')
          localStorage.removeItem('silog_refresh')
        })
        .finally(() => setIsLoading(false))
    } else {
      setIsLoading(false)
    }
  }, [])

  const login = useCallback(async (credentials) => {
    const { data } = await authApi.login(credentials)
    localStorage.setItem('silog_access', data.access)
    localStorage.setItem('silog_refresh', data.refresh)
    setUser(data.user)
    return data
  }, [])

  const register = useCallback(async (payload) => {
    const { data } = await authApi.register(payload)
    localStorage.setItem('silog_access', data.tokens.access)
    localStorage.setItem('silog_refresh', data.tokens.refresh)
    setUser(data.user)
    return data
  }, [])

  const logout = useCallback(async () => {
    try {
      const refresh = localStorage.getItem('silog_refresh')
      if (refresh) await authApi.logout({ refresh })
    } catch (_) { /* best-effort */ }
    localStorage.removeItem('silog_access')
    localStorage.removeItem('silog_refresh')
    setUser(null)
  }, [])

  const updateUser = useCallback((updatedUser) => {
    setUser(prev => ({ ...prev, ...updatedUser }))
  }, [])

  return (
    <AuthContext.Provider value={{ user, isLoading, login, register, logout, updateUser }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}
