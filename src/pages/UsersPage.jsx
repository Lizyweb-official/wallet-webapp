import { useCallback, useEffect, useState } from 'react'
import PageHeader from '../components/PageHeader'
import Table from '../components/Table'
import Badge from '../components/Badge'
import Pagination from '../components/Pagination'
import Modal from '../components/Modal'
import Button from '../components/Button'
import * as adminApi from '../api/admin'
import { apiErrorMessage } from '../api/client'
import { formatDateTime } from '../utils/format'
import { COUNTRIES } from '../constants/countries'

const STATUS_COLORS = { active: 'green', deactivated: 'amber', deleted: 'red' }
const TIER_COLORS = { basic: 'slate', verified: 'blue', premium: 'amber' }
const DOCUMENT_LABELS = { passport: 'Passport', citizen_id: 'Citizen ID' }

function formatDocument(r) {
  if (!r.document_number) return '—'
  const label = DOCUMENT_LABELS[r.document_type] || r.document_type
  return `${r.document_number} (${label})`
}

export default function UsersPage() {
  const [users, setUsers] = useState([])
  const [meta, setMeta] = useState(null)
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [status, setStatus] = useState('')
  const [tier, setTier] = useState('')
  const [nationality, setNationality] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [selected, setSelected] = useState(null)
  const [showAddUser, setShowAddUser] = useState(false)

  const load = useCallback(() => {
    setLoading(true)
    adminApi
      .listUsers({
        page,
        search: search || undefined,
        status: status || undefined,
        tier: tier || undefined,
        nationality: nationality || undefined,
        per_page: 15,
      })
      .then((res) => {
        setUsers(res.data)
        setMeta(res.meta)
      })
      .catch((err) => setError(apiErrorMessage(err)))
      .finally(() => setLoading(false))
  }, [page, search, status, tier, nationality])

  useEffect(() => {
    load()
  }, [load])

  const handleFilterSubmit = (e) => {
    e.preventDefault()
    setPage(1)
    load()
  }

  return (
    <div>
      <PageHeader
        title="Users"
        subtitle="Manage user status, tier, and admin roles."
        actions={<Button onClick={() => setShowAddUser(true)}>Add user</Button>}
      />

      <form onSubmit={handleFilterSubmit} className="mb-4 flex flex-wrap gap-3">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search name, phone, or UPI handle"
          className="w-64 rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-primary-500 focus:outline-none"
        />
        <select value={status} onChange={(e) => setStatus(e.target.value)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm">
          <option value="">All statuses</option>
          <option value="active">Active</option>
          <option value="deactivated">Deactivated</option>
          <option value="deleted">Deleted</option>
        </select>
        <select value={tier} onChange={(e) => setTier(e.target.value)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm">
          <option value="">All tiers</option>
          <option value="basic">Basic</option>
          <option value="verified">Verified</option>
          <option value="premium">Premium</option>
        </select>
        <select
          value={nationality}
          onChange={(e) => setNationality(e.target.value)}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
        >
          <option value="">All nationalities</option>
          {COUNTRIES.map((country) => (
            <option key={country} value={country}>
              {country}
            </option>
          ))}
        </select>
        <Button type="submit" variant="outline">
          Apply
        </Button>
      </form>

      {error ? <p className="mb-3 text-sm text-red-600">{error}</p> : null}

      <Table
        columns={[
          { key: 'name', label: 'Name' },
          { key: 'phone', label: 'Phone' },
          { key: 'upi_handle', label: 'UPI handle' },
          { key: 'nationality', label: 'Nationality', render: (r) => r.nationality || '—' },
          { key: 'document_number', label: 'ID / Passport #', render: formatDocument },
          { key: 'status', label: 'Status', render: (r) => <Badge color={STATUS_COLORS[r.status]}>{r.status}</Badge> },
          { key: 'tier', label: 'Tier', render: (r) => <Badge color={TIER_COLORS[r.tier]}>{r.tier}</Badge> },
          { key: 'created_at', label: 'Joined', render: (r) => formatDateTime(r.created_at) },
          {
            key: 'actions',
            label: '',
            render: (r) => (
              <button onClick={() => setSelected(r)} className="text-sm font-semibold text-primary-600 hover:underline">
                Manage
              </button>
            ),
          },
        ]}
        rows={loading ? [] : users}
        rowKey={(r) => r.id}
        emptyMessage={loading ? 'Loading…' : 'No users found.'}
      />

      <Pagination meta={meta} onPageChange={setPage} />

      {selected ? (
        <ManageUserModal
          user={selected}
          onClose={() => setSelected(null)}
          onUpdated={() => {
            setSelected(null)
            load()
          }}
        />
      ) : null}

      {showAddUser ? (
        <AddUserModal
          onClose={() => setShowAddUser(false)}
          onCreated={() => {
            setShowAddUser(false)
            setPage(1)
            load()
          }}
        />
      ) : null}
    </div>
  )
}

function AddUserModal({ onClose, onCreated }) {
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [nationality, setNationality] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!name.trim() || !phone.trim() || !nationality) {
      setError('Name, phone, and nationality are all required.')
      return
    }
    setSaving(true)
    setError(null)
    try {
      await adminApi.createUser(name.trim(), phone.trim(), nationality)
      onCreated()
    } catch (err) {
      setError(apiErrorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal open title="Add user" onClose={onClose}>
      {error ? <p className="mb-3 text-sm text-red-600">{error}</p> : null}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-500">Full name</label>
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Alice Johnson"
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-500">Phone number</label>
          <input
            value={phone}
            onChange={(e) => setPhone(e.target.value.replace(/[^0-9+]/g, ''))}
            placeholder="9876543210"
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-500">Nationality</label>
          <select
            value={nationality}
            onChange={(e) => setNationality(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
          >
            <option value="">Select nationality…</option>
            {COUNTRIES.map((country) => (
              <option key={country} value={country}>
                {country}
              </option>
            ))}
          </select>
        </div>
        <p className="text-xs text-slate-400">
          The account is created active and phone-verified — the user can request a login OTP right away. They'll be
          asked to set a PIN on first login, same as any self-registered user.
        </p>
        <Button type="submit" loading={saving} className="w-full">
          Create user
        </Button>
      </form>
    </Modal>
  )
}

function ManageUserModal({ user, onClose, onUpdated }) {
  const [status, setStatus] = useState(user.status)
  const [tier, setTier] = useState(user.tier)
  const [role, setRole] = useState('')
  const [credUsername, setCredUsername] = useState(user.username || '')
  const [credPassword, setCredPassword] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)

  const run = async (fn) => {
    setSaving(true)
    setError(null)
    try {
      await fn()
      onUpdated()
    } catch (err) {
      setError(apiErrorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal open title={`Manage ${user.name}`} onClose={onClose}>
      {error ? <p className="mb-3 text-sm text-red-600">{error}</p> : null}

      <div className="mb-4 space-y-1 text-sm">
        <div className="flex justify-between">
          <span className="text-slate-500">Nationality</span>
          <span className="font-medium text-slate-800">{user.nationality || '—'}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-slate-500">{DOCUMENT_LABELS[user.document_type] || 'ID document'}</span>
          <span className="font-medium text-slate-800">{user.document_number || '—'}</span>
        </div>
      </div>

      <div className="space-y-4">
        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-500">Account status</label>
          <div className="flex gap-2">
            <select value={status} onChange={(e) => setStatus(e.target.value)} className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm">
              <option value="active">Active</option>
              <option value="deactivated">Deactivated</option>
              <option value="deleted">Deleted</option>
            </select>
            <Button variant="outline" loading={saving} onClick={() => run(() => adminApi.updateUserStatus(user.id, status))}>
              Save
            </Button>
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-500">Tier</label>
          <div className="flex gap-2">
            <select value={tier} onChange={(e) => setTier(e.target.value)} className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm">
              <option value="basic">Basic</option>
              <option value="verified">Verified</option>
              <option value="premium">Premium</option>
            </select>
            <Button variant="outline" loading={saving} onClick={() => run(() => adminApi.updateUserTier(user.id, tier))}>
              Save
            </Button>
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-semibold text-slate-500">Grant admin role</label>
          <div className="flex gap-2">
            <select value={role} onChange={(e) => setRole(e.target.value)} className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm">
              <option value="">Select role…</option>
              <option value="support">Support</option>
              <option value="admin">Admin</option>
              <option value="super-admin">Super Admin</option>
            </select>
            <Button
              variant="outline"
              loading={saving}
              disabled={!role}
              onClick={() => run(() => adminApi.assignUserRole(user.id, role))}
            >
              Assign
            </Button>
          </div>
          {user.roles?.length ? (
            <p className="mt-1 text-xs text-slate-400">Current roles: {user.roles.join(', ')}</p>
          ) : null}
        </div>

        <div className="border-t border-slate-100 pt-4">
          <label className="mb-1 block text-xs font-semibold text-slate-500">Admin login credentials</label>
          <p className="mb-2 text-xs text-slate-400">
            {user.has_admin_credentials
              ? 'This user can sign in to the admin panel with a username and password.'
              : 'Set a username and password so this user can sign in to the admin panel (in addition to holding an admin role).'}
          </p>
          <div className="space-y-2">
            <input
              value={credUsername}
              onChange={(e) => setCredUsername(e.target.value)}
              placeholder="Username"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <input
              value={credPassword}
              onChange={(e) => setCredPassword(e.target.value)}
              type="password"
              placeholder="New password (min 8 characters)"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <Button
              variant="outline"
              loading={saving}
              disabled={!credUsername || !credPassword}
              onClick={() => run(() => adminApi.setUserCredentials(user.id, credUsername, credPassword))}
            >
              Save credentials
            </Button>
          </div>
        </div>
      </div>
    </Modal>
  )
}
