import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router'
import * as rechargeApi from '../../api/recharge'
import { apiErrorMessage } from '../../api/client'
import { useRechargeAuth } from '../../context/RechargeAuthContext'
import { formatCurrency, formatDateTime } from '../../utils/format'
import Pagination from '../../components/Pagination'

export default function RechargeDashboardPage() {
  const { logout } = useRechargeAuth()
  const navigate = useNavigate()

  const [tab, setTab] = useState('recharge')

  const [summary, setSummary] = useState(null)
  const [history, setHistory] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const [fullHistory, setFullHistory] = useState([])
  const [fullHistoryMeta, setFullHistoryMeta] = useState(null)
  const [fullHistoryPage, setFullHistoryPage] = useState(1)
  const [fullHistoryLoading, setFullHistoryLoading] = useState(false)
  const [fullHistoryError, setFullHistoryError] = useState(null)

  const [phone, setPhone] = useState('')
  const [amount, setAmount] = useState('')
  const [password, setPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [formError, setFormError] = useState(null)
  const [successMessage, setSuccessMessage] = useState(null)

  const [lookup, setLookup] = useState(null) // { name, phone } | 'not_found' | null
  const [lookingUp, setLookingUp] = useState(false)

  const load = useCallback(() => {
    setError(null)
    Promise.all([rechargeApi.getSummary(), rechargeApi.getHistory({ per_page: 15 })])
      .then(([summaryRes, historyRes]) => {
        setSummary(summaryRes.data)
        setHistory(historyRes.data)
      })
      .catch((err) => setError(apiErrorMessage(err)))
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    load()
  }, [load])

  useEffect(() => {
    if (tab !== 'history') return
    setFullHistoryLoading(true)
    setFullHistoryError(null)
    rechargeApi
      .getHistory({ page: fullHistoryPage, per_page: 15 })
      .then((res) => {
        setFullHistory(res.data)
        setFullHistoryMeta(res.meta)
      })
      .catch((err) => setFullHistoryError(apiErrorMessage(err)))
      .finally(() => setFullHistoryLoading(false))
  }, [tab, fullHistoryPage])

  // Debounced "who is this" lookup so the operator can confirm they've got
  // the right person before handing out cash to a phone number.
  useEffect(() => {
    const trimmed = phone.trim()
    if (trimmed.length < 6) {
      setLookup(null)
      setLookingUp(false)
      return
    }
    setLookingUp(true)
    const timer = setTimeout(() => {
      rechargeApi
        .lookupUser(trimmed)
        .then((res) => setLookup(res.data || 'not_found'))
        .catch(() => setLookup(null))
        .finally(() => setLookingUp(false))
    }, 400)
    return () => clearTimeout(timer)
  }, [phone])

  const handleLogout = async () => {
    await logout()
    navigate('/recharge/login', { replace: true })
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setFormError(null)
    setSuccessMessage(null)
    if (!phone.trim() || !amount || Number(amount) <= 0) {
      setFormError('Enter the customer\'s phone number and a valid amount.')
      return
    }
    if (lookup === 'not_found') {
      setFormError('No active account found for this phone number.')
      return
    }
    if (!password) {
      setFormError('Enter your password to confirm.')
      return
    }
    setSubmitting(true)
    try {
      const res = await rechargeApi.rechargeUser(phone.trim(), Number(amount), password)
      setSuccessMessage(`Recharged ${formatCurrency(res.data.amount)} to ${res.data.user?.name || phone.trim()}.`)
      setPhone('')
      setAmount('')
      setLookup(null)
      load()
    } catch (err) {
      setFormError(apiErrorMessage(err))
    } finally {
      setPassword('')
      setSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="flex items-center justify-between border-b border-slate-200 bg-white px-6 py-4">
        <div>
          <h1 className="text-lg font-extrabold text-slate-900">{summary?.name || 'Recharge Center'}</h1>
          <p className="text-xs text-slate-400">{summary?.username}</p>
        </div>
        <button
          onClick={handleLogout}
          className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-600 hover:bg-slate-100"
        >
          Log out
        </button>
      </header>

      <main className="mx-auto max-w-2xl px-4 py-8">
        {error ? <p className="mb-4 text-sm text-red-600">{error}</p> : null}

        {summary ? (
          <div className="mb-6 grid grid-cols-3 gap-3">
            <StatCard label="Total recharged" value={formatCurrency(summary.total_recharged)} />
            <StatCard label="Total collected" value={formatCurrency(summary.total_collected)} />
            <StatCard label="Outstanding" value={formatCurrency(summary.outstanding_balance)} highlight />
          </div>
        ) : null}

        <div className="mb-6 flex gap-2 rounded-full bg-slate-100 p-1">
          <button
            onClick={() => setTab('recharge')}
            className={`flex-1 rounded-full py-2 text-sm font-semibold transition ${
              tab === 'recharge' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'
            }`}
          >
            Recharge
          </button>
          <button
            onClick={() => setTab('history')}
            className={`flex-1 rounded-full py-2 text-sm font-semibold transition ${
              tab === 'history' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'
            }`}
          >
            History
          </button>
        </div>

        {tab === 'recharge' ? (
          <>
            <div className="mb-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="mb-4 text-base font-bold text-slate-900">Recharge a customer</h2>
              {formError ? <p className="mb-3 text-sm text-red-600">{formError}</p> : null}
              {successMessage ? <p className="mb-3 text-sm text-green-700">{successMessage}</p> : null}
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-500">Customer phone number</label>
                  <input
                    value={phone}
                    onChange={(e) => setPhone(e.target.value.replace(/[^0-9+]/g, ''))}
                    placeholder="e.g. 9876543210"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-primary-500 focus:outline-none"
                  />
                  {lookingUp ? (
                    <p className="mt-1.5 text-xs text-slate-400">Checking…</p>
                  ) : lookup === 'not_found' ? (
                    <p className="mt-1.5 text-xs font-semibold text-red-600">No active account found for this number.</p>
                  ) : lookup ? (
                    <p className="mt-1.5 text-xs font-semibold text-green-700">✓ {lookup.name}</p>
                  ) : null}
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-500">Amount</label>
                  <input
                    value={amount}
                    onChange={(e) => setAmount(e.target.value.replace(/[^0-9.]/g, ''))}
                    placeholder="0.00"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-primary-500 focus:outline-none"
                  />
                </div>
                <div className="border-t border-slate-100 pt-4">
                  <label className="mb-1 block text-xs font-semibold text-slate-500">Your password (to confirm)</label>
                  <input
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    type="password"
                    placeholder="Enter your password"
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-primary-500 focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full rounded-full bg-primary-500 py-2.5 text-sm font-semibold text-white hover:bg-primary-600 disabled:opacity-50"
                >
                  {submitting ? 'Recharging…' : 'Recharge'}
                </button>
              </form>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="mb-4 text-base font-bold text-slate-900">Recent recharges</h2>
              {loading ? (
                <p className="text-sm text-slate-400">Loading…</p>
              ) : history.length === 0 ? (
                <p className="text-sm text-slate-400">No recharges yet.</p>
              ) : (
                <ul className="divide-y divide-slate-100">
                  {history.map((item) => (
                    <li key={item.reference_number} className="flex items-center justify-between py-3 text-sm">
                      <div>
                        <p className="font-semibold text-slate-800">{item.user?.name}</p>
                        <p className="text-xs text-slate-400">
                          {item.user?.phone} &middot; {formatDateTime(item.created_at)}
                        </p>
                      </div>
                      <span className="font-semibold text-slate-800">{formatCurrency(item.amount)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </>
        ) : (
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h2 className="mb-4 text-base font-bold text-slate-900">Full recharge history</h2>
            {fullHistoryError ? <p className="mb-3 text-sm text-red-600">{fullHistoryError}</p> : null}
            {fullHistoryLoading ? (
              <p className="text-sm text-slate-400">Loading…</p>
            ) : fullHistory.length === 0 ? (
              <p className="text-sm text-slate-400">No recharges yet.</p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {fullHistory.map((item) => (
                  <li key={item.reference_number} className="flex items-center justify-between py-3 text-sm">
                    <div>
                      <p className="font-semibold text-slate-800">{item.user?.name}</p>
                      <p className="text-xs text-slate-400">
                        {item.user?.phone} &middot; {formatDateTime(item.created_at)}
                      </p>
                    </div>
                    <span className="font-semibold text-slate-800">{formatCurrency(item.amount)}</span>
                  </li>
                ))}
              </ul>
            )}
            <Pagination meta={fullHistoryMeta} onPageChange={setFullHistoryPage} />
          </div>
        )}
      </main>
    </div>
  )
}

function StatCard({ label, value, highlight }) {
  return (
    <div className={`rounded-xl border p-4 ${highlight ? 'border-amber-200 bg-amber-50' : 'border-slate-200 bg-white'}`}>
      <p className="text-xs font-semibold text-slate-500">{label}</p>
      <p className={`mt-1 text-lg font-extrabold ${highlight ? 'text-amber-700' : 'text-slate-900'}`}>{value}</p>
    </div>
  )
}
