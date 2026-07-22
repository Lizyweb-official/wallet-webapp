import { useEffect, useState } from 'react'
import PageHeader from '../components/PageHeader'
import Card from '../components/Card'
import * as adminApi from '../api/admin'
import { apiErrorMessage } from '../api/client'
import { formatCurrency } from '../utils/format'

export default function SettingsPage() {
  const [settings, setSettings] = useState(null)
  const [error, setError] = useState(null)

  useEffect(() => {
    adminApi
      .getSettings()
      .then((res) => setSettings(res.data))
      .catch((err) => setError(apiErrorMessage(err)))
  }, [])

  if (error) return <p className="text-red-600">{error}</p>
  if (!settings) return <p className="text-slate-400">Loading…</p>

  const { wallet } = settings

  return (
    <div>
      <PageHeader title="Settings & Limits" subtitle={settings.note} />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <h3 className="mb-3 text-sm font-bold text-slate-700">Tier limits</h3>
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs uppercase text-slate-400">
                <th className="pb-2">Tier</th>
                <th className="pb-2">Daily</th>
                <th className="pb-2">Monthly</th>
                <th className="pb-2">Yearly</th>
              </tr>
            </thead>
            <tbody>
              {Object.entries(wallet.limits).map(([tier, limits]) => (
                <tr key={tier} className="border-t border-slate-100">
                  <td className="py-2 capitalize font-medium text-slate-800">{tier}</td>
                  <td className="py-2">{limits.daily ? formatCurrency(limits.daily) : 'Unlimited'}</td>
                  <td className="py-2">{limits.monthly ? formatCurrency(limits.monthly) : 'Unlimited'}</td>
                  <td className="py-2">{limits.yearly ? formatCurrency(limits.yearly) : 'Unlimited'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>

        <Card>
          <h3 className="mb-3 text-sm font-bold text-slate-700">OTP & PIN</h3>
          <Row label="OTP length" value={wallet.otp.length} />
          <Row label="OTP expiry (minutes)" value={wallet.otp.expiry_minutes} />
          <Row label="OTP max attempts" value={wallet.otp.max_attempts} />
          <Row label="OTP resend cooldown (sec)" value={wallet.otp.resend_cooldown_seconds} />
          <Row label="PIN length" value={wallet.pin.length} />
          <Row label="PIN max attempts" value={wallet.pin.max_attempts} />
          <Row label="PIN lockout (minutes)" value={wallet.pin.lockout_minutes} />
        </Card>

        <Card>
          <h3 className="mb-3 text-sm font-bold text-slate-700">Fees</h3>
          <Row label="Wallet to wallet" value={`${wallet.fees.wallet_to_wallet * 100}%`} />
          <Row label="Wallet to bank" value={`${wallet.fees.wallet_to_bank * 100}%`} />
          <Row label="Bank to wallet" value={`${wallet.fees.bank_to_wallet * 100}%`} />
        </Card>

        <Card>
          <h3 className="mb-3 text-sm font-bold text-slate-700">Rewards</h3>
          <Row label="Cashback rate" value={`${wallet.rewards.cashback_rate * 100}%`} />
          <Row label="Points per transaction" value={wallet.rewards.points_per_transaction} />
          <Row label="Minimum transaction for reward" value={formatCurrency(wallet.rewards.min_transaction_for_reward)} />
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
