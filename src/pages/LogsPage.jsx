import { useEffect, useState } from 'react'
import PageHeader from '../components/PageHeader'
import Button from '../components/Button'
import * as adminApi from '../api/admin'
import { apiErrorMessage } from '../api/client'

export default function LogsPage() {
  const [lines, setLines] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const load = () => {
    setLoading(true)
    setError(null)
    adminApi
      .getLogs(300)
      .then((res) => setLines(res.data.lines))
      .catch((err) => setError(apiErrorMessage(err)))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    load()
  }, [])

  return (
    <div>
      <PageHeader
        title="Application Logs"
        subtitle="Last 300 lines of storage/logs/laravel.log. Super-admin only."
        actions={
          <Button variant="outline" onClick={load} loading={loading}>
            Refresh
          </Button>
        }
      />

      {error ? <p className="mb-3 text-sm text-red-600">{error}</p> : null}

      <div className="max-h-[70vh] overflow-auto rounded-xl border border-slate-800 bg-slate-950 p-4 font-mono text-xs text-slate-200">
        {lines.length === 0 ? (
          <p className="text-slate-500">No log lines available.</p>
        ) : (
          lines.map((line, i) => (
            <div key={i} className="whitespace-pre-wrap border-b border-slate-800/60 py-0.5 last:border-0">
              {line}
            </div>
          ))
        )}
      </div>
    </div>
  )
}
