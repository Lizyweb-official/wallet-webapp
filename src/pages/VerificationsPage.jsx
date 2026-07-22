import { useCallback, useEffect, useState } from 'react'
import PageHeader from '../components/PageHeader'
import Table from '../components/Table'
import Badge from '../components/Badge'
import Modal from '../components/Modal'
import Button from '../components/Button'
import * as adminApi from '../api/admin'
import { apiErrorMessage } from '../api/client'
import { formatDateTime } from '../utils/format'

const STATUS_COLORS = { pending: 'amber', approved: 'green', rejected: 'red' }

export default function VerificationsPage() {
  const [items, setItems] = useState([])
  const [status, setStatus] = useState('pending')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [selected, setSelected] = useState(null)

  const load = useCallback(() => {
    setLoading(true)
    adminApi
      .listVerifications({ status: status || undefined, per_page: 30 })
      .then((res) => setItems(res.data))
      .catch((err) => setError(apiErrorMessage(err)))
      .finally(() => setLoading(false))
  }, [status])

  useEffect(() => {
    load()
  }, [load])

  return (
    <div>
      <PageHeader title="Identity Verifications" subtitle="Review passport submissions and approve or reject them." />

      <div className="mb-4 flex gap-2">
        {['pending', 'approved', 'rejected', ''].map((s) => (
          <button
            key={s || 'all'}
            onClick={() => setStatus(s)}
            className={`rounded-full px-3 py-1.5 text-sm font-medium ${
              status === s ? 'bg-primary-500 text-white' : 'bg-white text-slate-600 border border-slate-300'
            }`}
          >
            {s || 'All'}
          </button>
        ))}
      </div>

      {error ? <p className="mb-3 text-sm text-red-600">{error}</p> : null}

      <Table
        columns={[
          { key: 'user', label: 'User', render: (r) => `${r.user.name} (${r.user.phone})` },
          { key: 'passport_number', label: 'Passport #' },
          { key: 'passport_expiry', label: 'Expiry' },
          { key: 'status', label: 'Status', render: (r) => <Badge color={STATUS_COLORS[r.status]}>{r.status}</Badge> },
          { key: 'created_at', label: 'Submitted', render: (r) => formatDateTime(r.created_at) },
          {
            key: 'actions',
            label: '',
            render: (r) => (
              <button onClick={() => setSelected(r)} className="text-sm font-semibold text-primary-600 hover:underline">
                Review
              </button>
            ),
          },
        ]}
        rows={loading ? [] : items}
        rowKey={(r) => r.id}
        emptyMessage={loading ? 'Loading…' : 'No verifications found.'}
      />

      {selected ? (
        <ReviewModal
          verification={selected}
          onClose={() => setSelected(null)}
          onDone={() => {
            setSelected(null)
            load()
          }}
        />
      ) : null}
    </div>
  )
}

function ReviewModal({ verification, onClose, onDone }) {
  const [passportUrl, setPassportUrl] = useState(null)
  const [selfieUrl, setSelfieUrl] = useState(null)
  const [imgError, setImgError] = useState(null)
  const [reason, setReason] = useState('')
  const [showRejectForm, setShowRejectForm] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)

  useEffect(() => {
    let passport, selfie
    Promise.all([adminApi.getPassportImageUrl(verification.id), adminApi.getSelfieImageUrl(verification.id)])
      .then(([p, s]) => {
        passport = p
        selfie = s
        setPassportUrl(p)
        setSelfieUrl(s)
      })
      .catch((err) => setImgError(apiErrorMessage(err)))

    return () => {
      if (passport) URL.revokeObjectURL(passport)
      if (selfie) URL.revokeObjectURL(selfie)
    }
  }, [verification.id])

  const handleApprove = async () => {
    setSaving(true)
    setError(null)
    try {
      await adminApi.approveVerification(verification.id)
      onDone()
    } catch (err) {
      setError(apiErrorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  const handleReject = async () => {
    if (!reason.trim()) {
      setError('A rejection reason is required.')
      return
    }
    setSaving(true)
    setError(null)
    try {
      await adminApi.rejectVerification(verification.id, reason.trim())
      onDone()
    } catch (err) {
      setError(apiErrorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal open title={`Verification — ${verification.user.name}`} onClose={onClose}>
      {error ? <p className="mb-3 text-sm text-red-600">{error}</p> : null}
      {imgError ? <p className="mb-3 text-sm text-red-600">{imgError}</p> : null}

      <div className="mb-4 space-y-1 text-sm">
        <div className="flex justify-between">
          <span className="text-slate-500">Passport number</span>
          <span className="font-medium text-slate-800">{verification.passport_number}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-slate-500">Expiry</span>
          <span className="font-medium text-slate-800">{verification.passport_expiry}</span>
        </div>
      </div>

      <div className="mb-4 grid grid-cols-2 gap-3">
        <div>
          <p className="mb-1 text-xs font-semibold text-slate-500">Passport photo</p>
          {passportUrl ? (
            <img src={passportUrl} alt="Passport" className="h-40 w-full rounded-lg border border-slate-200 object-cover" />
          ) : (
            <div className="flex h-40 w-full items-center justify-center rounded-lg border border-slate-200 text-xs text-slate-400">
              Loading…
            </div>
          )}
        </div>
        <div>
          <p className="mb-1 text-xs font-semibold text-slate-500">Selfie</p>
          {selfieUrl ? (
            <img src={selfieUrl} alt="Selfie" className="h-40 w-full rounded-lg border border-slate-200 object-cover" />
          ) : (
            <div className="flex h-40 w-full items-center justify-center rounded-lg border border-slate-200 text-xs text-slate-400">
              Loading…
            </div>
          )}
        </div>
      </div>

      {verification.status === 'pending' ? (
        showRejectForm ? (
          <div className="space-y-2">
            <textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              rows={2}
              placeholder="Reason for rejection"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
            <div className="flex gap-2">
              <Button variant="danger" loading={saving} onClick={handleReject}>
                Confirm rejection
              </Button>
              <Button variant="outline" onClick={() => setShowRejectForm(false)}>
                Cancel
              </Button>
            </div>
          </div>
        ) : (
          <div className="flex gap-2">
            <Button loading={saving} onClick={handleApprove}>
              Approve
            </Button>
            <Button variant="danger" onClick={() => setShowRejectForm(true)}>
              Reject
            </Button>
          </div>
        )
      ) : (
        <Badge color={STATUS_COLORS[verification.status]}>{verification.status}</Badge>
      )}
    </Modal>
  )
}
