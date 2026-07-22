import api from './client'

export function adminLogin(username, password) {
  return api.post('/admin/auth/login', { username, password })
}

export function forgotPassword(username) {
  return api.post('/admin/auth/forgot-password', { username })
}

export function resetPassword(username, otp, password, password_confirmation) {
  return api.post('/admin/auth/reset-password', { username, otp, password, password_confirmation })
}

export function me() {
  return api.get('/auth/me')
}

export function logout() {
  return api.post('/auth/logout')
}
