import { useCallback, useEffect, useState } from 'react'
import PageHeader from '../components/PageHeader'
import Table from '../components/Table'
import Badge from '../components/Badge'
import Pagination from '../components/Pagination'
import Modal from '../components/Modal'
import Button from '../components/Button'
import * as adminApi from '../api/admin'
import { apiErrorMessage } from '../api/client'
import { formatCurrency, formatDateTime } from '../utils/format'

const STATUS_COLORS = {
  success: 'green',
  pending: 'amber',
  failed: 'red',
  cancelled: 'slate',
  refunded: 'amber',
  reversed: 'amber',
}

export default function TransactionsPage() {
  const [items, setItems] = useState([])
  const [meta, setMeta] = useState(null)
  const [page, setPage] = useState(1)
  const [type, setType] = useState('')
  const [status, setStatus] = useState('')
  const [search, setSearch] = useState('')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [selected, setSelected] = useState(null)

  const load = useCallback(() => {
    setLoading(true)
    adminApi
      .listTransactions({
        page,
        type: type || undefined,
        status: status || undefined,
        search: search || undefined,
        from: from || undefined,
        to: to || undefined,
        per_page: 15,
      })
      .then((res) => {
        setItems(res.data)
        setMeta(res.meta)
      })
      .catch((err) => setError(apiErrorMessage(err)))
      .finally(() => setLoading(false))
  }, [page, type, status, search, from, to])

  useEffect(() => {
    load()
  }, [load])

  return (
    <div>
      <PageHeader title="Transactions" subtitle="Every wallet, account, and bank transfer." />

      <form
        onSubmit={(e) => {
          e.preventDefault()
          setPage(1)
          load()
        }}
        className="mb-4 flex flex-wrap items-center gap-3"
      >
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search sender/receiver phone"
          className="w-56 rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-primary-500 focus:outline-none"
        />
        <select value={type} onChange={(e) => setType(e.target.value)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm">
          <option value="">All types</option>
          <option value="wallet_to_wallet">Wallet to wallet</option>
          <option value="wallet_to_bank">Wallet to bank</option>
          <option value="bank_to_wallet">Bank to wallet</option>
          <option value="account_to_account">Account to account</option>
          <option value="account_to_wallet">Account to wallet</option>
          <option value="wallet_to_account">Wallet to account</option>
        </select>
        <select value={status} onChange={(e) => setStatus(e.target.value)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm">
          <option value="">All statuses</option>
          <option value="success">Success</option>
          <option value="pending">Pending</option>
          <option value="failed">Failed</option>
          <option value="cancelled">Cancelled</option>
          <option value="refunded">Refunded</option>
          <option value="reversed">Reversed</option>
        </select>
        <label className="flex items-center gap-2 text-sm text-slate-500">
          From
          <input
            type="date"
            value={from}
            onChange={(e) => setFrom(e.target.value)}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </label>
        <label className="flex items-center gap-2 text-sm text-slate-500">
          To
          <input
            type="date"
            value={to}
            onChange={(e) => setTo(e.target.value)}
            className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </label>
        <Button type="submit" variant="outline">
          Apply
        </Button>
      </form>

      {error ? <p className="mb-3 text-sm text-red-600">{error}</p> : null}

      <Table
        columns={[
          { key: 'reference_number', label: 'Reference' },
          { key: 'type', label: 'Type', render: (r) => r.type.replace(/_/g, ' ') },
          { key: 'amount', label: 'Amount', render: (r) => formatCurrency(r.amount) },
          { key: 'status', label: 'Status', render: (r) => <Badge color={STATUS_COLORS[r.status]}>{r.status}</Badge> },
          { key: 'sender', label: 'Sender', render: (r) => r.sender?.name || '—' },
          { key: 'receiver', label: 'Receiver', render: (r) => r.receiver?.name || '—' },
          { key: 'created_at', label: 'Date', render: (r) => formatDateTime(r.created_at) },
          {
            key: 'actions',
            label: '',
            render: (r) => (
              <button onClick={() => setSelected(r)} className="text-sm font-semibold text-primary-600 hover:underline">
                View
              </button>
            ),
          },
        ]}
        rows={loading ? [] : items}
        rowKey={(r) => r.reference_number}
        emptyMessage={loading ? 'Loading…' : 'No transactions found.'}
      />

      <Pagination meta={meta} onPageChange={setPage} />

      {selected ? (
        <TransactionModal
          transfer={selected}
          onClose={() => setSelected(null)}
          onReversed={() => {
            setSelected(null)
            load()
          }}
        />
      ) : null}
    </div>
  )
}

function TransactionModal({ transfer, onClose, onReversed }) {
  const [reason, setReason] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)
  const [confirmingReverse, setConfirmingReverse] = useState(false)

  const handleReverse = async () => {
    if (!reason.trim()) {
      setError('A reason is required to reverse a transaction.')
      return
    }
    setSaving(true)
    setError(null)
    try {
      await adminApi.reverseTransaction(transfer.reference_number, reason.trim())
      onReversed()
    } catch (err) {
      setError(apiErrorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal open title={transfer.reference_number} onClose={onClose}>
      {error ? <p className="mb-3 text-sm text-red-600">{error}</p> : null}

      <div className="space-y-1 text-sm">
        <Row label="Type" value={transfer.type.replace(/_/g, ' ')} />
        <Row label="Status" value={transfer.status} />
        <Row label="Amount sent" value={formatCurrency(transfer.amount)} />
        <Row label="Fee" value={formatCurrency(transfer.fee)} />
        {['wallet_to_wallet', 'account_to_account'].includes(transfer.type) ? (
          <Row label="Recipient received" value={formatCurrency(transfer.amount - transfer.fee)} />
        ) : (
          <Row label="Total" value={formatCurrency(transfer.total_amount)} />
        )}
        <Row label="Sender" value={transfer.sender?.name || '—'} />
        <Row label="Receiver" value={transfer.receiver?.name || '—'} />
        <Row label="Date" value={formatDateTime(transfer.completed_at || transfer.created_at)} />
        {transfer.failure_reason ? <Row label="Reason" value={transfer.failure_reason} /> : null}
      </div>

      {transfer.status === 'success' ? (
        confirmingReverse ? (
          <div className="mt-4 space-y-2 border-t border-slate-100 pt-4">
            <label className="block text-xs font-semibold text-slate-500">Reversal reason</label>
            <textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              rows={2}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <div className="flex gap-2">
              <Button variant="danger" loading={saving} onClick={handleReverse}>
                Confirm reversal
              </Button>
              <Button variant="outline" onClick={() => setConfirmingReverse(false)}>
                Cancel
              </Button>
            </div>
          </div>
        ) : (
          <Button variant="danger" className="mt-4" onClick={() => setConfirmingReverse(true)}>
            Reverse transaction
          </Button>
        )
      ) : null}
    </Modal>
  )
}

function Row({ label, value }) {
  return (
    <div className="flex justify-between border-b border-slate-100 py-1.5 last:border-0">
      <span className="text-slate-500">{label}</span>
      <span className="font-medium capitalize text-slate-800">{value}</span>
    </div>
  )
}
