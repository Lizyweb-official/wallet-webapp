import { useEffect, useState } from 'react'
import PageHeader from '../components/PageHeader'
import StatCard from '../components/StatCard'
import Card from '../components/Card'
import * as adminApi from '../api/admin'
import { apiErrorMessage } from '../api/client'
import { formatCurrency } from '../utils/format'

export default function DashboardPage() {
  const [stats, setStats] = useState(null)
  const [error, setError] = useState(null)

  useEffect(() => {
    adminApi
      .getDashboard()
      .then((res) => setStats(res.data))
      .catch((err) => setError(apiErrorMessage(err)))
  }, [])

  if (error) return <p className="text-red-600">{error}</p>
  if (!stats) return <p className="text-slate-400">Loading…</p>

  return (
    <div>
      <PageHeader title="Dashboard" subtitle="A snapshot of the wallet platform right now." />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <StatCard label="Total users" value={stats.users.total} hint={`${stats.users.active} active`} />
        <StatCard
          label="Total platform balance"
          value={formatCurrency(stats.wallets.total_balance)}
          hint={`${formatCurrency(stats.wallets.total_frozen)} frozen`}
        />
        <StatCard
          label="Transactions today"
          value={stats.transactions.today_count}
          hint={formatCurrency(stats.transactions.today_amount)}
        />
        <StatCard label="Pending verifications" value={stats.verifications.pending} hint="Needs review" />
        <StatCard
          label="Fees collected"
          value={formatCurrency(stats.fees.total)}
          hint={`${formatCurrency(stats.fees.today)} today`}
        />
      </div>

      <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card>
          <h3 className="mb-3 text-sm font-bold text-slate-700">Users</h3>
          <Row label="Active" value={stats.users.active} />
          <Row label="Verified tier" value={stats.users.verified} />
          <Row label="Premium tier" value={stats.users.premium} />
        </Card>

        <Card>
          <h3 className="mb-3 text-sm font-bold text-slate-700">Wallets</h3>
          <Row label="Wallet balance (spendable)" value={formatCurrency(stats.wallets.total_wallet_balance)} />
          <Row label="Account balance (admin-funded)" value={formatCurrency(stats.wallets.total_account_balance)} />
          <Row label="Collected from centers" value={formatCurrency(stats.wallets.total_center_collected)} />
          <Row label="Active" value={stats.wallets.active} />
          <Row label="Frozen" value={stats.wallets.frozen} />
        </Card>

        <Card>
          <h3 className="mb-3 text-sm font-bold text-slate-700">Verifications</h3>
          <Row label="Pending" value={stats.verifications.pending} />
          <Row label="Approved" value={stats.verifications.approved} />
          <Row label="Rejected" value={stats.verifications.rejected} />
        </Card>

        <Card>
          <h3 className="mb-3 text-sm font-bold text-slate-700">Transactions</h3>
          <Row label="Total (all time)" value={stats.transactions.total_count} />
          <Row label="Pending" value={stats.transactions.pending} />
        </Card>

        <Card>
          <h3 className="mb-3 text-sm font-bold text-slate-700">Fees collected</h3>
          <Row label="Today" value={formatCurrency(stats.fees.today)} />
          <Row label="Total (all time)" value={formatCurrency(stats.fees.total)} />
        </Card>

        <Card>
          <h3 className="mb-3 text-sm font-bold text-slate-700">Rewards</h3>
          <Row label="Unscratched cards" value={stats.rewards.unscratched} />
          <Row label="Unredeemed cards" value={stats.rewards.unredeemed} />
        </Card>
      </div>
    </div>
  )
}

function Row({ label, value }) {
  return (
    <div className="flex justify-between border-b border-slate-100 py-1.5 text-sm last:border-0">
      <span className="text-slate-500">{label}</span>
      <span className="font-semibold text-slate-800">{value}</span>
    </div>
  )
}
