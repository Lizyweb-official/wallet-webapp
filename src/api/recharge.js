import rechargeApi from './rechargeClient'

export const login = (username, password) => rechargeApi.post('/recharge/auth/login', { username, password })
export const logout = () => rechargeApi.post('/recharge/auth/logout')
export const me = () => rechargeApi.get('/recharge/auth/me')

export const getSummary = () => rechargeApi.get('/recharge/summary')
export const getHistory = (params = {}) => rechargeApi.get('/recharge/history', { params })
export const lookupUser = (phone) => rechargeApi.get('/recharge/lookup', { params: { phone } })
export const rechargeUser = (phone, amount, password) => rechargeApi.post('/recharge', { phone, amount, password })
