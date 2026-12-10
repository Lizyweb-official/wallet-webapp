import axios from 'axios'
import { API_BASE_URL } from './client'

// A fully separate axios instance (and token storage key) from the admin
// client — recharge center operators are a different kind of actor entirely
// (see RechargeCenter on the backend), authenticated with their own Sanctum
// tokens. Keeping the two clients apart means an admin session and a
// recharge-operator session can coexist in the same browser without either
// one clobbering the other's stored token.
const TOKEN_KEY = 'wallet_recharge_token'

export const rechargeApi = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
  headers: { Accept: 'application/json' },
})

let onUnauthorized = null

export function setRechargeUnauthorizedHandler(handler) {
  onUnauthorized = handler
}

export function getStoredRechargeToken() {
  return localStorage.getItem(TOKEN_KEY)
}

export function setStoredRechargeToken(token) {
  if (token) localStorage.setItem(TOKEN_KEY, token)
  else localStorage.removeItem(TOKEN_KEY)
}

rechargeApi.interceptors.request.use((config) => {
  const token = getStoredRechargeToken()
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

rechargeApi.interceptors.response.use(
  (response) => response.data,
  (error) => {
    if (error.response?.status === 401 && onUnauthorized) {
      onUnauthorized()
    }
    return Promise.reject(error)
  },
)

export default rechargeApi
