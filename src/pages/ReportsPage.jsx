import { useState } from 'react'
import PageHeader from '../components/PageHeader'
import Card from '../components/Card'
import StatCard from '../components/StatCard'
import Button from '../components/Button'
import * as adminApi from '../api/admin'
import { apiErrorMessage } from '../api/client'
import { formatCurrency } from '../utils/format'

export default function ReportsPage() {
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [summary, setSummary] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  const load = async (e) => {
    e?.preventDefault()
    setLoading(true)
    setError(null)
    try {
      const res = await adminApi.getTransactionsSummary({ from: from || undefined, to: to || undefined })
      setSummary(res.data)
    } catch (err) {
      setError(apiErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div>
      <PageHeader title="Reports" subtitle="Transaction volume and fee revenue for a date range." />

      <form onSubmit={load} className="mb-6 flex flex-wrap items-end gap-3">
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-500">From</label>
          <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm" />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-500">To</label>
          <input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm" />
        </div>
        <Button type="submit" loading={loading}>
          Generate report
        </Button>
      </form>

      {error ? <p className="mb-3 text-sm text-red-600">{error}</p> : null}

      {summary ? (
        <>
          <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <StatCard label="Total volume" value={formatCurrency(summary.total_volume)} />
            <StatCard label="Total fees collected" value={formatCurrency(summary.total_fees_collected)} />
          </div>

          <Card>
            <h3 className="mb-3 text-sm font-bold text-slate-700">Volume by type</h3>
            {Object.entries(summary.volume_by_type).map(([type, amount]) => (
              <div key={type} className="flex justify-between border-b border-slate-100 py-2 text-sm last:border-0">
                <span className="capitalize text-slate-500">{type.replace(/_/g, ' ')}</span>
                <span className="font-semibold text-slate-800">{formatCurrency(amount)}</span>
              </div>
            ))}
          </Card>
        </>
      ) : (
        <p className="text-sm text-slate-400">Choose a date range and generate a report.</p>
      )}
    </div>
  )
}
