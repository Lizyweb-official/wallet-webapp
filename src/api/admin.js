import api from './client'

// Dashboard
export const getDashboard = () => api.get('/admin/dashboard')

// Users
export const listUsers = (params = {}) => api.get('/admin/users', { params })
export const createUser = (name, phone, nationality) => api.post('/admin/users', { name, phone, nationality })
export const getUser = (id) => api.get(`/admin/users/${id}`)
export const updateUserStatus = (id, status) => api.put(`/admin/users/${id}/status`, { status })
export const updateUserTier = (id, tier) => api.put(`/admin/users/${id}/tier`, { tier })
export const assignUserRole = (id, role) => api.put(`/admin/users/${id}/role`, { role })
export const setUserCredentials = (id, username, password) =>
  api.put(`/admin/users/${id}/credentials`, { username, password })

// Wallets
export const listWallets = (params = {}) => api.get('/admin/wallets', { params })
export const freezeWallet = (id) => api.post(`/admin/wallets/${id}/freeze`)
export const unfreezeWallet = (id) => api.post(`/admin/wallets/${id}/unfreeze`)
export const adjustWallet = (id, payload) => api.post(`/admin/wallets/${id}/adjust`, payload)
export const sendWalletAdjustOtp = (id) => api.post(`/admin/wallets/${id}/adjust/send-otp`)

// Transactions
export const listTransactions = (params = {}) => api.get('/admin/transactions', { params })
export const getTransaction = (reference) => api.get(`/admin/transactions/${reference}`)
export const reverseTransaction = (reference, reason) =>
  api.post(`/admin/transactions/${reference}/reverse`, { reason })

// Rewards
export const listRewardCards = (params = {}) => api.get('/admin/rewards', { params })

// Verifications
export const listVerifications = (params = {}) => api.get('/admin/verifications', { params })
export const approveVerification = (id) => api.post(`/admin/verifications/${id}/approve`)
export const rejectVerification = (id, reason) => api.post(`/admin/verifications/${id}/reject`, { reason })

// Document images are behind Bearer auth, so a plain <img src> won't work —
// fetch as a blob via axios (which attaches the token) and hand back an
// object URL. Callers must revokeObjectURL() when done to avoid leaking memory.
export const getDocumentImageUrl = async (id) => {
  const res = await api.get(`/admin/verifications/${id}/document-image`, { responseType: 'blob' })
  return URL.createObjectURL(res)
}
export const getSelfieImageUrl = async (id) => {
  const res = await api.get(`/admin/verifications/${id}/selfie-image`, { responseType: 'blob' })
  return URL.createObjectURL(res)
}

// Banks
export const listBankAccounts = (params = {}) => api.get('/admin/banks', { params })
export const verifyBankAccount = (id) => api.post(`/admin/banks/${id}/verify`)

// Reports
export const getTransactionsSummary = (params = {}) =>
  api.get('/admin/reports/transactions-summary', { params })

// Notifications
export const broadcastNotification = (payload) => api.post('/admin/notifications/broadcast', payload)

// Roles & permissions
export const listRoles = () => api.get('/admin/roles')
export const listPermissions = () => api.get('/admin/permissions')

// Settings & limits
export const getSettings = () => api.get('/admin/settings')
export const getLimitsConfig = () => api.get('/admin/limits')

// Logs
export const getLogs = (lines = 200) => api.get('/admin/logs', { params: { lines } })

// Recharge centers
export const listRechargeCenters = (params = {}) => api.get('/admin/recharge-centers', { params })
export const createRechargeCenter = (name, username, password) =>
  api.post('/admin/recharge-centers', { name, username, password })
export const getRechargeCenter = (id) => api.get(`/admin/recharge-centers/${id}`)
export const getRechargeCenterHistory = (id, params = {}) =>
  api.get(`/admin/recharge-centers/${id}/history`, { params })
export const getRechargeCenterCollections = (id) => api.get(`/admin/recharge-centers/${id}/collections`)
export const setRechargeCenterStatus = (id, status) => api.put(`/admin/recharge-centers/${id}/status`, { status })
export const resetRechargeCenterPassword = (id, password) =>
  api.put(`/admin/recharge-centers/${id}/password`, { password })
export const collectRechargeCenterCash = (id, amount, notes, adminPassword) =>
  api.post(`/admin/recharge-centers/${id}/collect`, { amount, notes, admin_password: adminPassword })
