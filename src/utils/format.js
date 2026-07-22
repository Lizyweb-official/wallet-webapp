export function formatCurrency(amount, currency = 'XOF') {
  const value = Number(amount || 0)
  const formatted = value.toLocaleString('fr-CI', { minimumFractionDigits: 0, maximumFractionDigits: 0 })
  return currency === 'XOF' ? `${formatted} CFA` : `${formatted} ${currency}`
}

export function formatDateTime(isoString) {
  if (!isoString) return '—'
  return new Date(isoString).toLocaleString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}
