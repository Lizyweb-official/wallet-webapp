import { useState } from 'react'
import PageHeader from '../components/PageHeader'
import Card from '../components/Card'
import Button from '../components/Button'
import * as adminApi from '../api/admin'
import { apiErrorMessage } from '../api/client'

export default function NotificationsPage() {
  const [title, setTitle] = useState('')
  const [body, setBody] = useState('')
  const [sending, setSending] = useState(false)
  const [error, setError] = useState(null)
  const [result, setResult] = useState(null)

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError(null)
    setResult(null)
    if (!title.trim() || !body.trim()) {
      setError('Both a title and message body are required.')
      return
    }
    setSending(true)
    try {
      const res = await adminApi.broadcastNotification({ title: title.trim(), body: body.trim() })
      setResult(`Sent to ${res.data.sent_to} users.`)
      setTitle('')
      setBody('')
    } catch (err) {
      setError(apiErrorMessage(err))
    } finally {
      setSending(false)
    }
  }

  return (
    <div>
      <PageHeader title="Notifications" subtitle="Broadcast a push/in-app notification to every verified user." />

      <Card className="max-w-lg">
        {error ? <p className="mb-3 text-sm text-red-600">{error}</p> : null}
        {result ? <p className="mb-3 text-sm text-green-600">{result}</p> : null}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-500">Title</label>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={100}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              placeholder="Scheduled maintenance"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-500">Message</label>
            <textarea
              value={body}
              onChange={(e) => setBody(e.target.value)}
              maxLength={500}
              rows={4}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              placeholder="The app will be briefly unavailable tonight at 2 AM."
            />
          </div>
          <Button type="submit" loading={sending}>
            Send to all users
          </Button>
        </form>
      </Card>
    </div>
  )
}
