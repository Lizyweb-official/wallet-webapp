import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router'
import PageHeader from '../components/PageHeader'
import Table from '../components/Table'
import Badge from '../components/Badge'
import Modal from '../components/Modal'
import Button from '../components/Button'
import * as adminApi from '../api/admin'
import { apiErrorMessage } from '../api/client'
import { formatCurrency } from '../utils/format'

const STATUS_COLORS = { active: 'green', inactive: 'slate' }

export default function RechargeCentersPage() {
  const navigate = useNavigate()
  const [centers, setCenters] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [actionError, setActionError] = useState(null)
  const [creating, setCreating] = useState(false)
  const [collecting, setCollecting] = useState(null)
  const [resettingPassword, setResettingPassword] = useState(null)

  const load = useCallback(() => {
    setLoading(true)
    adminApi
      .listRechargeCenters({ per_page: 50 })
      .then((res) => setCenters(res.data))
      .catch((err) => setError(apiErrorMessage(err)))
      .finally(() => setLoading(false))
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const toggleStatus = async (center) => {
    setActionError(null)
    try {
      await adminApi.setRechargeCenterStatus(center.id, center.status === 'active' ? 'inactive' : 'active')
      load()
    } catch (err) {
      setActionError(apiErrorMessage(err))
    }
  }

  return (
    <div>
      <PageHeader
        title="Recharge Centers"
        subtitle="Cash-in points that can top up any customer's account by phone number. Track what each center owes until it's physically collected."
        actions={<Button onClick={() => setCreating(true)}>Add center</Button>}
      />

      {(error || actionError) ? <p className="mb-3 text-sm text-red-600">{error || actionError}</p> : null}

      <Table
        columns={[
          { key: 'name', label: 'Center', render: (r) => <span className="font-semibold text-primary-700">{r.name}</span> },
          { key: 'username', label: 'Username' },
          { key: 'total_recharged', label: 'Total recharged', render: (r) => formatCurrency(r.total_recharged) },
          { key: 'total_collected', label: 'Total collected', render: (r) => formatCurrency(r.total_collected) },
          {
            key: 'outstanding_balance',
            label: 'Outstanding',
            render: (r) => (
              <span className={r.outstanding_balance > 0 ? 'font-semibold text-amber-700' : 'text-slate-500'}>
                {formatCurrency(r.outstanding_balance)}
              </span>
            ),
          },
          { key: 'status', label: 'Status', render: (r) => <Badge color={STATUS_COLORS[r.status]}>{r.status}</Badge> },
          {
            key: 'actions',
            label: '',
            render: (r) => (
              <div className="flex gap-3" onClick={(e) => e.stopPropagation()}>
                <button
                  onClick={() => setCollecting(r)}
                  disabled={r.outstanding_balance <= 0}
                  className="text-sm font-semibold text-primary-600 hover:underline disabled:cursor-not-allowed disabled:text-slate-300 disabled:no-underline"
                >
                  Collect
                </button>
                <button onClick={() => setResettingPassword(r)} className="text-sm font-semibold text-primary-600 hover:underline">
                  Reset password
                </button>
                <button onClick={() => toggleStatus(r)} className="text-sm font-semibold text-primary-600 hover:underline">
                  {r.status === 'active' ? 'Deactivate' : 'Activate'}
                </button>
              </div>
            ),
          },
        ]}
        rows={loading ? [] : centers}
        rowKey={(r) => r.id}
        onRowClick={(r) => navigate(`/recharge-centers/${r.id}`)}
        emptyMessage={loading ? 'Loading…' : 'No recharge centers yet.'}
      />

      {creating ? (
        <CreateCenterModal
          onClose={() => setCreating(false)}
          onDone={() => {
            setCreating(false)
            load()
          }}
        />
      ) : null}

      {collecting ? (
        <CollectCashModal
          center={collecting}
          onClose={() => setCollecting(null)}
          onDone={() => {
            setCollecting(null)
            load()
          }}
        />
      ) : null}

      {resettingPassword ? (
        <ResetPasswordModal center={resettingPassword} onClose={() => setResettingPassword(null)} />
      ) : null}
    </div>
  )
}

function CreateCenterModal({ onClose, onDone }) {
  const [name, setName] = useState('')
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError(null)
    if (!name.trim() || !username.trim() || password.length < 8) {
      setError('Enter a center name, username, and a password of at least 8 characters.')
      return
    }
    setSaving(true)
    try {
      await adminApi.createRechargeCenter(name.trim(), username.trim(), password)
      onDone()
    } catch (err) {
      setError(apiErrorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal open title="Add recharge center" onClose={onClose}>
      {error ? <p className="mb-3 text-sm text-red-600">{error}</p> : null}
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-500">Center name</label>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Downtown Market Kiosk"
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-500">Login username</label>
          <input
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="e.g. downtown-kiosk"
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-500">Login password</label>
          <input
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            type="password"
            placeholder="At least 8 characters"
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
        <p className="text-xs text-slate-400">
          Give this username and password to whoever will operate this recharge center — they'll use it to sign in at
          the separate recharge center login page, not this admin panel.
        </p>
        <Button type="submit" loading={saving} className="w-full">
          Create center
        </Button>
      </form>
    </Modal>
  )
}

function CollectCashModal({ center, onClose, onDone }) {
  const [amount, setAmount] = useState(String(center.outstanding_balance))
  const [notes, setNotes] = useState('')
  const [adminPassword, setAdminPassword] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError(null)
    if (!amount || Number(amount) <= 0) {
      setError('Enter a valid amount.')
      return
    }
    if (Number(amount) > center.outstanding_balance) {
      setError(`Cannot exceed the outstanding balance of ${formatCurrency(center.outstanding_balance)}.`)
      return
    }
    if (!adminPassword) {
      setError('Enter your admin password to confirm.')
      return
    }
    setSaving(true)
    try {
      await adminApi.collectRechargeCenterCash(center.id, Number(amount), notes.trim() || undefined, adminPassword)
      onDone()
    } catch (err) {
      setError(apiErrorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal open title={`Collect cash — ${center.name}`} onClose={onClose}>
      {error ? <p className="mb-3 text-sm text-red-600">{error}</p> : null}
      <p className="mb-4 text-sm text-slate-500">
        Outstanding balance: <span className="font-semibold text-slate-800">{formatCurrency(center.outstanding_balance)}</span>
      </p>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-500">Amount collected</label>
          <input
            value={amount}
            onChange={(e) => setAmount(e.target.value.replace(/[^0-9.]/g, ''))}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            placeholder="0.00"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-500">Notes (optional)</label>
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            rows={2}
          />
        </div>
        <div className="border-t border-slate-100 pt-4">
          <label className="mb-1 block text-xs font-semibold text-slate-500">Your admin password (to confirm)</label>
          <input
            value={adminPassword}
            onChange={(e) => setAdminPassword(e.target.value)}
            type="password"
            placeholder="Enter your password"
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
        <Button type="submit" loading={saving} className="w-full">
          Record collection
        </Button>
      </form>
    </Modal>
  )
}

function ResetPasswordModal({ center, onClose }) {
  const [password, setPassword] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)
  const [done, setDone] = useState(false)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError(null)
    if (password.length < 8) {
      setError('Password must be at least 8 characters.')
      return
    }
    setSaving(true)
    try {
      await adminApi.resetRechargeCenterPassword(center.id, password)
      setDone(true)
    } catch (err) {
      setError(apiErrorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal open title={`Reset password — ${center.name}`} onClose={onClose}>
      {error ? <p className="mb-3 text-sm text-red-600">{error}</p> : null}
      {done ? (
        <p className="text-sm text-green-700">Password reset. Give the new password to the center operator.</p>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-500">New password</label>
            <input
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              type="password"
              placeholder="At least 8 characters"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <Button type="submit" loading={saving} className="w-full">
            Reset password
          </Button>
        </form>
      )}
    </Modal>
  )
}
