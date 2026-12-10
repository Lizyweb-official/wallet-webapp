import { useCallback, useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router'
import PageHeader from '../components/PageHeader'
import Table from '../components/Table'
import Badge from '../components/Badge'
import Pagination from '../components/Pagination'
import Button from '../components/Button'
import * as adminApi from '../api/admin'
import { apiErrorMessage } from '../api/client'
import { formatCurrency, formatDateTime } from '../utils/format'

const STATUS_COLORS = { active: 'green', inactive: 'slate' }

export default function RechargeCenterDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()

  const [center, setCenter] = useState(null)
  const [history, setHistory] = useState([])
  const [historyMeta, setHistoryMeta] = useState(null)
  const [historyPage, setHistoryPage] = useState(1)
  const [collections, setCollections] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const loadCenter = useCallback(() => {
    return adminApi
      .getRechargeCenter(id)
      .then((res) => setCenter(res.data))
      .catch((err) => setError(apiErrorMessage(err)))
  }, [id])

  const loadHistory = useCallback(() => {
    return adminApi
      .getRechargeCenterHistory(id, { page: historyPage, per_page: 15 })
      .then((res) => {
        setHistory(res.data)
        setHistoryMeta(res.meta)
      })
      .catch((err) => setError(apiErrorMessage(err)))
  }, [id, historyPage])

  const loadCollections = useCallback(() => {
    return adminApi
      .getRechargeCenterCollections(id)
      .then((res) => setCollections(res.data))
      .catch((err) => setError(apiErrorMessage(err)))
  }, [id])

  useEffect(() => {
    setLoading(true)
    Promise.all([loadCenter(), loadHistory(), loadCollections()]).finally(() => setLoading(false))
  }, [loadCenter, loadHistory, loadCollections])

  if (loading && !center) {
    return (
      <div>
        <PageHeader title="Recharge center" />
        <p className="text-sm text-slate-400">Loading…</p>
      </div>
    )
  }

  if (error && !center) {
    return (
      <div>
        <PageHeader title="Recharge center" />
        <p className="text-sm text-red-600">{error}</p>
      </div>
    )
  }

  return (
    <div>
      <PageHeader
        title={center?.name}
        subtitle={`Username: ${center?.username}`}
        actions={
          <Button variant="outline" onClick={() => navigate('/recharge-centers')}>
            Back to centers
          </Button>
        }
      />

      {error ? <p className="mb-3 text-sm text-red-600">{error}</p> : null}

      <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatCard label="Total recharged" value={formatCurrency(center.total_recharged)} />
        <StatCard label="Total collected" value={formatCurrency(center.total_collected)} />
        <StatCard label="Outstanding" value={formatCurrency(center.outstanding_balance)} highlight={center.outstanding_balance > 0} />
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-semibold text-slate-500">Status</p>
          <p className="mt-1.5">
            <Badge color={STATUS_COLORS[center.status]}>{center.status}</Badge>
          </p>
        </div>
      </div>

      <section className="mb-8">
        <h2 className="mb-3 text-base font-bold text-slate-900">Recharge history</h2>
        <Table
          columns={[
            { key: 'reference_number', label: 'Reference' },
            { key: 'customer', label: 'Customer', render: (r) => r.user?.name || '—' },
            { key: 'phone', label: 'Phone', render: (r) => r.user?.phone || '—' },
            { key: 'amount', label: 'Amount', render: (r) => formatCurrency(r.amount) },
            { key: 'created_at', label: 'Date', render: (r) => formatDateTime(r.created_at) },
          ]}
          rows={history}
          rowKey={(r) => r.reference_number}
          emptyMessage="No recharges yet."
        />
        <Pagination meta={historyMeta} onPageChange={setHistoryPage} />
      </section>

      <section>
        <h2 className="mb-3 text-base font-bold text-slate-900">Collection history</h2>
        <Table
          columns={[
            { key: 'amount', label: 'Amount', render: (r) => formatCurrency(r.amount) },
            { key: 'collected_by', label: 'Collected by', render: (r) => r.collected_by || '—' },
            { key: 'notes', label: 'Notes', render: (r) => r.notes || '—' },
            { key: 'created_at', label: 'Date', render: (r) => formatDateTime(r.created_at) },
          ]}
          rows={collections}
          rowKey={(r) => `${r.created_at}-${r.amount}`}
          emptyMessage="Nothing collected from this center yet."
        />
      </section>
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
