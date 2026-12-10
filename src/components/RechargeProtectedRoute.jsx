import { Navigate, Outlet } from 'react-router'
import { useRechargeAuth } from '../context/RechargeAuthContext'

export default function RechargeProtectedRoute() {
  const { isAuthenticated, bootstrapping } = useRechargeAuth()

  if (bootstrapping) {
    return <div className="flex min-h-screen items-center justify-center text-slate-400">Loading…</div>
  }

  if (!isAuthenticated) {
    return <Navigate to="/recharge/login" replace />
  }

  return <Outlet />
}
