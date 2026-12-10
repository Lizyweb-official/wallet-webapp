import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import * as rechargeApi from '../api/recharge'
import { getStoredRechargeToken, setRechargeUnauthorizedHandler, setStoredRechargeToken } from '../api/rechargeClient'

const RechargeAuthContext = createContext(null)

export function RechargeAuthProvider({ children }) {
  const [center, setCenter] = useState(null)
  const [bootstrapping, setBootstrapping] = useState(true)

  const clearSession = useCallback(() => {
    setStoredRechargeToken(null)
    setCenter(null)
  }, [])

  useEffect(() => {
    setRechargeUnauthorizedHandler(clearSession)
  }, [clearSession])

  useEffect(() => {
    const token = getStoredRechargeToken()
    if (!token) {
      setBootstrapping(false)
      return
    }
    rechargeApi
      .me()
      .then((res) => setCenter(res.data))
      .catch(() => clearSession())
      .finally(() => setBootstrapping(false))
  }, [clearSession])

  const completeAuth = useCallback((authData) => {
    setStoredRechargeToken(authData.token)
    setCenter(authData.recharge_center)
  }, [])

  const logout = useCallback(async () => {
    try {
      await rechargeApi.logout()
    } catch (e) {
      // ignore network errors on logout, clear session locally regardless
    }
    clearSession()
  }, [clearSession])

  const value = useMemo(
    () => ({
      center,
      bootstrapping,
      isAuthenticated: !!center,
      completeAuth,
      logout,
    }),
    [center, bootstrapping, completeAuth, logout],
  )

  return <RechargeAuthContext.Provider value={value}>{children}</RechargeAuthContext.Provider>
}

export function useRechargeAuth() {
  const ctx = useContext(RechargeAuthContext)
  if (!ctx) throw new Error('useRechargeAuth must be used within a RechargeAuthProvider')
  return ctx
}
