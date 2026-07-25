import { useCallback, useEffect, useState } from 'react'
import PageHeader from '../components/PageHeader'
import Table from '../components/Table'
import Badge from '../components/Badge'
import Modal from '../components/Modal'
import Button from '../components/Button'
import ImageLightbox from '../components/ImageLightbox'
import * as adminApi from '../api/admin'
import { apiErrorMessage } from '../api/client'
import { formatDateTime } from '../utils/format'

const STATUS_COLORS = { pending: 'amber', approved: 'green', rejected: 'red' }
const DOCUMENT_LABELS = { passport: 'Passport', citizen_id: 'Citizen ID' }

export default function VerificationsPage() {
  const [items, setItems] = useState([])
  const [status, setStatus] = useState('pending')
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [selected, setSelected] = useState(null)

  const load = useCallback(() => {
    setLoading(true)
    adminApi
      .listVerifications({ status: status || undefined, search: search || undefined, per_page: 30 })
      .then((res) => setItems(res.data))
      .catch((err) => setError(apiErrorMessage(err)))
      .finally(() => setLoading(false))
  }, [status, search])

  useEffect(() => {
    load()
  }, [load])

  return (
    <div>
      <PageHeader title="Identity Verifications" subtitle="Review passport and citizen ID submissions and approve or reject them." />

      <form
        onSubmit={(e) => {
          e.preventDefault()
          load()
        }}
        className="mb-4 flex flex-wrap gap-3"
      >
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search phone number"
          className="w-56 rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-primary-500 focus:outline-none"
        />
        <Button type="submit" variant="outline">
          Apply
        </Button>
      </form>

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
          { key: 'nationality', label: 'Nationality', render: (r) => r.user.nationality || '—' },
          {
            key: 'document_type',
            label: 'Document type',
            render: (r) => DOCUMENT_LABELS[r.document_type] || r.document_type,
          },
          { key: 'document_number', label: 'Document #' },
          { key: 'document_expiry', label: 'Expiry' },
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
  const documentLabel = DOCUMENT_LABELS[verification.document_type] || verification.document_type
  const [documentUrl, setDocumentUrl] = useState(null)
  const [selfieUrl, setSelfieUrl] = useState(null)
  const [imgError, setImgError] = useState(null)
  const [reason, setReason] = useState('')
  const [showRejectForm, setShowRejectForm] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)
  const [lightbox, setLightbox] = useState(null)

  useEffect(() => {
    let docUrl, selfie
    Promise.all([adminApi.getDocumentImageUrl(verification.id), adminApi.getSelfieImageUrl(verification.id)])
      .then(([d, s]) => {
        docUrl = d
        selfie = s
        setDocumentUrl(d)
        setSelfieUrl(s)
      })
      .catch((err) => setImgError(apiErrorMessage(err)))

    return () => {
      if (docUrl) URL.revokeObjectURL(docUrl)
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
          <span className="text-slate-500">Nationality</span>
          <span className="font-medium text-slate-800">{verification.user.nationality || '—'}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-slate-500">{documentLabel} number</span>
          <span className="font-medium text-slate-800">{verification.document_number}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-slate-500">Expiry</span>
          <span className="font-medium text-slate-800">{verification.document_expiry}</span>
        </div>
      </div>

      <div className="mb-4 grid grid-cols-2 gap-3">
        <div>
          <p className="mb-1 text-xs font-semibold text-slate-500">{documentLabel} photo</p>
          {documentUrl ? (
            <img
              src={documentUrl}
              alt={documentLabel}
              onClick={() => setLightbox({ src: documentUrl, alt: documentLabel })}
              className="h-40 w-full cursor-zoom-in rounded-lg border border-slate-200 object-cover transition hover:opacity-90"
            />
          ) : (
            <div className="flex h-40 w-full items-center justify-center rounded-lg border border-slate-200 text-xs text-slate-400">
              Loading…
            </div>
          )}
        </div>
        <div>
          <p className="mb-1 text-xs font-semibold text-slate-500">Selfie</p>
          {selfieUrl ? (
            <img
              src={selfieUrl}
              alt="Selfie"
              onClick={() => setLightbox({ src: selfieUrl, alt: 'Selfie' })}
              className="h-40 w-full cursor-zoom-in rounded-lg border border-slate-200 object-cover transition hover:opacity-90"
            />
          ) : (
            <div className="flex h-40 w-full items-center justify-center rounded-lg border border-slate-200 text-xs text-slate-400">
              Loading…
            </div>
          )}
        </div>
      </div>

      <ImageLightbox src={lightbox?.src} alt={lightbox?.alt} onClose={() => setLightbox(null)} />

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
