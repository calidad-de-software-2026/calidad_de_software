import axios from 'axios'
import { clearSession, getToken, saveSession } from './session'

// En desarrollo Vite redirige /api -> http://localhost:3000 (ver vite.config.js).
// En producción se usa VITE_API_URL.
const http = axios.create({
  baseURL: import.meta.env.DEV ? '/api' : import.meta.env.VITE_API_URL,
  timeout: 15000,
})

http.interceptors.request.use((config) => {
  const token = getToken()
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

http.interceptors.response.use(
  (response) => response.data,
  (error) => {
    const status = error.response?.status
    const isLoginRequest = error.config?.url?.startsWith('/auth/')

    // Token caducado en cualquier pantalla interna -> volver al login
    if (status === 401 && !isLoginRequest) {
      clearSession()
      window.location.assign('/login')
    }
    return Promise.reject(new Error(toMessage(error)))
  },
)

/** Convierte cualquier error de red/API en un mensaje legible en español */
function toMessage(error) {
  if (!error.response) {
    return 'No hay conexión con la API. ¿Está corriendo en http://localhost:3000?'
  }
  const { status, data } = error.response
  const message = Array.isArray(data?.message) ? data.message.join('. ') : data?.message
  if (status >= 500 && !message) return 'Error interno del servidor'
  return message || `Error ${status}`
}

// ---------- Auth ----------
export async function login(email, password) {
  const session = await http.post('/auth/login', { email, password })
  saveSession(session)
  return session
}

export async function register(email, password) {
  const session = await http.post('/auth/register', { email, password })
  saveSession(session)
  return session
}

export const logout = () => clearSession()
export const getMe = () => http.get('/auth/me')

// ---------- Reportes ----------
export const getMyReports = () => http.get('/reports')
export const createReport = (report) => http.post('/reports', report)
export const deleteReport = (id) => http.delete(`/reports/${id}`)
export const checkPlaca = (placa) => http.get(`/reports/check/${encodeURIComponent(placa)}`)

// ---------- Historial (avistamientos) ----------
export const getMyHistory = () => http.get('/history')

// ---------- Admin ----------
export const getAllReports = () => http.get('/admin/reports')
export const getAllHistory = () => http.get('/admin/history')
export const getReportsStats = () => http.get('/admin/reports/stats')
