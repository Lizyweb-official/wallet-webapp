import { Routes, Route, Navigate } from 'react-router'
import { AuthProvider } from './context/AuthContext'
import { RechargeAuthProvider } from './context/RechargeAuthContext'
import ProtectedRoute from './components/ProtectedRoute'
import RechargeProtectedRoute from './components/RechargeProtectedRoute'
import AdminLayout from './layouts/AdminLayout'
import LoginPage from './pages/LoginPage'
import ForgotPasswordPage from './pages/ForgotPasswordPage'
import DashboardPage from './pages/DashboardPage'
import UsersPage from './pages/UsersPage'
import WalletsPage from './pages/WalletsPage'
import TransactionsPage from './pages/TransactionsPage'
import RewardsPage from './pages/RewardsPage'
import VerificationsPage from './pages/VerificationsPage'
import BanksPage from './pages/BanksPage'
import RechargeCentersPage from './pages/RechargeCentersPage'
import RechargeCenterDetailPage from './pages/RechargeCenterDetailPage'
import ReportsPage from './pages/ReportsPage'
import NotificationsPage from './pages/NotificationsPage'
import RolesPage from './pages/RolesPage'
import SettingsPage from './pages/SettingsPage'
import LogsPage from './pages/LogsPage'
import RechargeLoginPage from './pages/recharge/RechargeLoginPage'
import RechargeDashboardPage from './pages/recharge/RechargeDashboardPage'

export default function App() {
  return (
    <AuthProvider>
      <RechargeAuthProvider>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />

          {/* Recharge center operators are a separate login/session from the
              admin panel entirely - no shared AdminLayout, no admin nav. */}
          <Route path="/recharge/login" element={<RechargeLoginPage />} />
          <Route element={<RechargeProtectedRoute />}>
            <Route path="/recharge" element={<RechargeDashboardPage />} />
          </Route>

          <Route element={<ProtectedRoute />}>
            <Route element={<AdminLayout />}>
              <Route path="/" element={<DashboardPage />} />
              <Route path="/users" element={<UsersPage />} />
              <Route path="/wallets" element={<WalletsPage />} />
              <Route path="/transactions" element={<TransactionsPage />} />
              <Route path="/rewards" element={<RewardsPage />} />
              <Route path="/verifications" element={<VerificationsPage />} />
              <Route path="/banks" element={<BanksPage />} />
              <Route path="/recharge-centers" element={<RechargeCentersPage />} />
              <Route path="/recharge-centers/:id" element={<RechargeCenterDetailPage />} />
              <Route path="/reports" element={<ReportsPage />} />
              <Route path="/notifications" element={<NotificationsPage />} />
              <Route path="/roles" element={<RolesPage />} />
              <Route path="/settings" element={<SettingsPage />} />
              <Route path="/logs" element={<LogsPage />} />
            </Route>
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </RechargeAuthProvider>
    </AuthProvider>
  )
}
