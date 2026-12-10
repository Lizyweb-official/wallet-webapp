import { NavLink, Outlet, useNavigate } from 'react-router'
import { useAuth } from '../context/AuthContext'

const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', end: true },
  { to: '/users', label: 'Users' },
  { to: '/wallets', label: 'Wallets' },
  { to: '/transactions', label: 'Transactions' },
  { to: '/rewards', label: 'Rewards' },
  { to: '/verifications', label: 'Verifications' },
  { to: '/recharge-centers', label: 'Recharge Centers' },
  { to: '/reports', label: 'Reports' },
  { to: '/notifications', label: 'Notifications' },
  { to: '/roles', label: 'Roles & Permissions' },
  { to: '/settings', label: 'Settings & Limits' },
]

export default function AdminLayout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const isSuperAdmin = user?.roles?.includes('super-admin')

  const handleLogout = async () => {
    await logout()
    navigate('/login', { replace: true })
  }

  const items = isSuperAdmin ? [...NAV_ITEMS, { to: '/logs', label: 'Logs' }] : NAV_ITEMS

  return (
    <div className="flex min-h-screen bg-slate-50">
      <aside className="flex w-64 shrink-0 flex-col border-r border-slate-200 bg-white">
        <div className="flex items-center gap-2 px-6 py-5">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-primary-500 text-sm font-bold text-white">
            W
          </div>
          <span className="text-lg font-extrabold text-slate-900">Zemapay Admin</span>
        </div>

        <nav className="flex-1 space-y-1 px-3">
          {items.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                `block rounded-lg px-3 py-2 text-sm font-medium ${
                  isActive ? 'bg-primary-50 text-primary-700' : 'text-slate-600 hover:bg-slate-100'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="border-t border-slate-200 px-4 py-4">
          <p className="truncate text-sm font-semibold text-slate-800">{user?.name}</p>
          <p className="truncate text-xs text-slate-400">{user?.phone}</p>
          <button
            onClick={handleLogout}
            className="mt-3 w-full rounded-lg border border-slate-300 py-1.5 text-sm font-medium text-slate-600 hover:bg-slate-100"
          >
            Log out
          </button>
        </div>
      </aside>

      <main className="flex-1 overflow-y-auto p-8">
        <Outlet />
      </main>
    </div>
  )
}
