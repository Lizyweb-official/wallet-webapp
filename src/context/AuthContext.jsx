import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import * as authApi from '../api/auth'
import { getStoredToken, setStoredToken, setUnauthorizedHandler } from '../api/client'

const AuthContext = createContext(null)

const ADMIN_ROLES = ['super-admin', 'admin', 'support']

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [bootstrapping, setBootstrapping] = useState(true)

  const clearSession = useCallback(() => {
    setStoredToken(null)
    setUser(null)
  }, [])

  useEffect(() => {
    setUnauthorizedHandler(clearSession)
  }, [clearSession])

  useEffect(() => {
    const token = getStoredToken()
    if (!token) {
      setBootstrapping(false)
      return
    }
    authApi
      .me()
      .then((res) => setUser(res.data))
      .catch(() => clearSession())
      .finally(() => setBootstrapping(false))
  }, [clearSession])

  const completeAuth = useCallback((authData) => {
    setStoredToken(authData.token)
    setUser(authData.user)
  }, [])

  const logout = useCallback(async () => {
    try {
      await authApi.logout()
    } catch (e) {
      // ignore network errors on logout, clear session locally regardless
    }
    clearSession()
  }, [clearSession])

  const isAdmin = !!user?.roles?.some((r) => ADMIN_ROLES.includes(r))

  const value = useMemo(
    () => ({
      user,
      bootstrapping,
      isAuthenticated: !!user,
      isAdmin,
      completeAuth,
      logout,
      clearSession,
    }),
    [user, bootstrapping, isAdmin, completeAuth, logout, clearSession],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider')
  return ctx
}
