import { useCallback, useEffect, useState } from 'react'
import PageHeader from '../components/PageHeader'
import Table from '../components/Table'
import Badge from '../components/Badge'
import Button from '../components/Button'
import * as adminApi from '../api/admin'
import { apiErrorMessage } from '../api/client'
import { formatDateTime } from '../utils/format'

export default function BanksPage() {
  const [items, setItems] = useState([])
  const [verifiedFilter, setVerifiedFilter] = useState('')
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const load = useCallback(() => {
    setLoading(true)
    const params = { per_page: 30 }
    if (verifiedFilter !== '') params.is_verified = verifiedFilter
    if (search) params.search = search
    adminApi
      .listBankAccounts(params)
      .then((res) => setItems(res.data))
      .catch((err) => setError(apiErrorMessage(err)))
      .finally(() => setLoading(false))
  }, [verifiedFilter, search])

  useEffect(() => {
    load()
  }, [load])

  const handleVerify = async (bank) => {
    setError(null)
    try {
      await adminApi.verifyBankAccount(bank.id)
      load()
    } catch (err) {
      setError(apiErrorMessage(err))
    }
  }

  return (
    <div>
      <PageHeader title="Bank Accounts" subtitle="Verify user-linked bank accounts before withdrawals are allowed." />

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
        <select
          value={verifiedFilter}
          onChange={(e) => setVerifiedFilter(e.target.value)}
          className="rounded-lg border border-slate-300 px-3 py-2 text-sm"
        >
          <option value="">All accounts</option>
          <option value="false">Pending verification</option>
          <option value="true">Verified</option>
        </select>
        <Button type="submit" variant="outline">
          Apply
        </Button>
      </form>

      {error ? <p className="mb-3 text-sm text-red-600">{error}</p> : null}

      <Table
        columns={[
          { key: 'user', label: 'User', render: (r) => `${r.user.name} (${r.user.phone})` },
          { key: 'bank_name', label: 'Bank' },
          { key: 'masked_account_number', label: 'Account' },
          { key: 'ifsc_code', label: 'IFSC' },
          { key: 'is_primary', label: 'Primary', render: (r) => (r.is_primary ? 'Yes' : 'No') },
          {
            key: 'is_verified',
            label: 'Status',
            render: (r) => <Badge color={r.is_verified ? 'green' : 'amber'}>{r.is_verified ? 'Verified' : 'Pending'}</Badge>,
          },
          { key: 'created_at', label: 'Added', render: (r) => formatDateTime(r.created_at) },
          {
            key: 'actions',
            label: '',
            render: (r) =>
              !r.is_verified ? (
                <button onClick={() => handleVerify(r)} className="text-sm font-semibold text-primary-600 hover:underline">
                  Verify
                </button>
              ) : null,
          },
        ]}
        rows={loading ? [] : items}
        rowKey={(r) => r.id}
        emptyMessage={loading ? 'Loading…' : 'No bank accounts found.'}
      />
    </div>
  )
}
