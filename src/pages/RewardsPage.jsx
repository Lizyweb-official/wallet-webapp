import { useCallback, useEffect, useState } from 'react'
import PageHeader from '../components/PageHeader'
import Table from '../components/Table'
import Badge from '../components/Badge'
import * as adminApi from '../api/admin'
import { apiErrorMessage } from '../api/client'
import { formatCurrency, formatDateTime } from '../utils/format'

export default function RewardsPage() {
  const [items, setItems] = useState([])
  const [rewardType, setRewardType] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const load = useCallback(() => {
    setLoading(true)
    adminApi
      .listRewardCards({ reward_type: rewardType || undefined, per_page: 30 })
      .then((res) => setItems(res.data))
      .catch((err) => setError(apiErrorMessage(err)))
      .finally(() => setLoading(false))
  }, [rewardType])

  useEffect(() => {
    load()
  }, [load])

  return (
    <div>
      <PageHeader title="Rewards" subtitle="All scratch cards issued across the platform." />

      <select
        value={rewardType}
        onChange={(e) => setRewardType(e.target.value)}
        className="mb-4 rounded-lg border border-slate-300 px-3 py-2 text-sm"
      >
        <option value="">All reward types</option>
        <option value="cashback">Cashback</option>
        <option value="points">Points</option>
        <option value="coupon">Coupon</option>
        <option value="lucky">Lucky</option>
      </select>

      {error ? <p className="mb-3 text-sm text-red-600">{error}</p> : null}

      <Table
        columns={[
          { key: 'user', label: 'User', render: (r) => `${r.user.name} (${r.user.upi_handle})` },
          { key: 'reward_type', label: 'Type', render: (r) => <Badge color="blue">{r.reward_type}</Badge> },
          {
            key: 'reward_value',
            label: 'Value',
            render: (r) => (r.reward_type === 'coupon' ? r.coupon_code : r.reward_value ? formatCurrency(r.reward_value) : '—'),
          },
          { key: 'is_scratched', label: 'Scratched', render: (r) => (r.is_scratched ? 'Yes' : 'No') },
          { key: 'is_redeemed', label: 'Redeemed', render: (r) => (r.is_redeemed ? 'Yes' : 'No') },
          { key: 'created_at', label: 'Issued', render: (r) => formatDateTime(r.created_at) },
        ]}
        rows={loading ? [] : items}
        rowKey={(r) => r.id}
        emptyMessage={loading ? 'Loading…' : 'No reward cards found.'}
      />
    </div>
  )
}
