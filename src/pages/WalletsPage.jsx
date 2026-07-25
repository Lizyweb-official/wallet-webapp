import { useCallback, useEffect, useState } from 'react'
import PageHeader from '../components/PageHeader'
import Table from '../components/Table'
import Badge from '../components/Badge'
import Pagination from '../components/Pagination'
import Modal from '../components/Modal'
import Button from '../components/Button'
import * as adminApi from '../api/admin'
import { apiErrorMessage } from '../api/client'
import { formatCurrency } from '../utils/format'

const STATUS_COLORS = { active: 'green', frozen: 'amber', closed: 'red' }
const DOCUMENT_LABELS = { passport: 'Passport', citizen_id: 'Citizen ID' }

function formatOwnerDocument(r) {
  if (!r.user?.document_number) return '—'
  const label = DOCUMENT_LABELS[r.user.document_type] || r.user.document_type
  return `${r.user.document_number} (${label})`
}

export default function WalletsPage() {
  const [wallets, setWallets] = useState([])
  const [meta, setMeta] = useState(null)
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [adjusting, setAdjusting] = useState(null)
  const [actionError, setActionError] = useState(null)

  const load = useCallback(() => {
    setLoading(true)
    adminApi
      .listWallets({ page, search: search || undefined, status: status || undefined, per_page: 15 })
      .then((res) => {
        setWallets(res.data)
        setMeta(res.meta)
      })
      .catch((err) => setError(apiErrorMessage(err)))
      .finally(() => setLoading(false))
  }, [page, search, status])

  useEffect(() => {
    load()
  }, [load])

  const toggleFreeze = async (wallet) => {
    setActionError(null)
    try {
      if (wallet.status === 'frozen') await adminApi.unfreezeWallet(wallet.id)
      else await adminApi.freezeWallet(wallet.id)
      load()
    } catch (err) {
      setActionError(apiErrorMessage(err))
    }
  }

  return (
    <div>
      <PageHeader
        title="Wallets"
        subtitle="Account is the admin-funded balance; Wallet is what users spend, send, and pay with. Adjustments default to Account."
      />

      <form
        onSubmit={(e) => {
          e.preventDefault()
          setPage(1)
          load()
        }}
        className="mb-4 flex flex-wrap gap-3"
      >
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search phone number or wallet number"
          className="w-64 rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-primary-500 focus:outline-none"
        />
        <select value={status} onChange={(e) => setStatus(e.target.value)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm">
          <option value="">All statuses</option>
          <option value="active">Active</option>
          <option value="frozen">Frozen</option>
          <option value="closed">Closed</option>
        </select>
        <Button type="submit" variant="outline">
          Apply
        </Button>
      </form>

      {(error || actionError) ? <p className="mb-3 text-sm text-red-600">{error || actionError}</p> : null}

      <Table
        columns={[
          { key: 'wallet_number', label: 'Wallet number' },
          { key: 'user', label: 'Owner', render: (r) => (r.user ? `${r.user.name} (${r.user.phone})` : '—') },
          { key: 'nationality', label: 'Nationality', render: (r) => r.user?.nationality || '—' },
          { key: 'document_number', label: 'ID / Passport #', render: formatOwnerDocument },
          {
            key: 'account_balance',
            label: 'Account balance',
            render: (r) => (r.user?.account_balance != null ? formatCurrency(r.user.account_balance, r.currency) : '—'),
          },
          { key: 'balance', label: 'Wallet balance', render: (r) => formatCurrency(r.balance, r.currency) },
          { key: 'frozen_balance', label: 'Frozen', render: (r) => formatCurrency(r.frozen_balance, r.currency) },
          { key: 'status', label: 'Status', render: (r) => <Badge color={STATUS_COLORS[r.status]}>{r.status}</Badge> },
          {
            key: 'actions',
            label: '',
            render: (r) => (
              <div className="flex gap-3">
                <button onClick={() => toggleFreeze(r)} className="text-sm font-semibold text-primary-600 hover:underline">
                  {r.status === 'frozen' ? 'Unfreeze' : 'Freeze'}
                </button>
                <button onClick={() => setAdjusting(r)} className="text-sm font-semibold text-primary-600 hover:underline">
                  Adjust
                </button>
              </div>
            ),
          },
        ]}
        rows={loading ? [] : wallets}
        rowKey={(r) => r.id}
        emptyMessage={loading ? 'Loading…' : 'No wallets found.'}
      />

      <Pagination meta={meta} onPageChange={setPage} />

      {adjusting ? (
        <AdjustWalletModal
          wallet={adjusting}
          onClose={() => setAdjusting(null)}
          onDone={() => {
            setAdjusting(null)
            load()
          }}
        />
      ) : null}
    </div>
  )
}

function AdjustWalletModal({ wallet, onClose, onDone }) {
  const [bucket, setBucket] = useState('account')
  const [type, setType] = useState('credit')
  const [amount, setAmount] = useState('')
  const [reason, setReason] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError(null)
    if (!amount || Number(amount) <= 0 || !reason.trim()) {
      setError('Enter a valid amount and reason.')
      return
    }
    setSaving(true)
    try {
      await adminApi.adjustWallet(wallet.id, { bucket, type, amount: Number(amount), reason: reason.trim() })
      onDone()
    } catch (err) {
      setError(apiErrorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal open title={`Adjust ${wallet.wallet_number}`} onClose={onClose}>
      {error ? <p className="mb-3 text-sm text-red-600">{error}</p> : null}
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-500">Balance</label>
          <select value={bucket} onChange={(e) => setBucket(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm">
            <option value="account">Account (admin-funded balance)</option>
            <option value="wallet">Wallet (spendable balance)</option>
          </select>
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-500">Type</label>
          <select value={type} onChange={(e) => setType(e.target.value)} className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm">
            <option value="credit">Credit (add funds)</option>
            <option value="debit">Debit (remove funds)</option>
          </select>
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-500">Amount</label>
          <input
            value={amount}
            onChange={(e) => setAmount(e.target.value.replace(/[^0-9.]/g, ''))}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            placeholder="0.00"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-500">Reason (required, audited)</label>
          <textarea
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            rows={2}
          />
        </div>
        <Button type="submit" loading={saving} className="w-full">
          Apply adjustment
        </Button>
      </form>
    </Modal>
  )
}
