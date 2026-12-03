// Sesión del usuario en localStorage: una sola clave, un solo lugar.
const KEY = 'godeye.session'

export function getSession() {
  try {
    return JSON.parse(localStorage.getItem(KEY)) ?? null
  } catch {
    return null
  }
}

export function saveSession({ token, user }) {
  localStorage.setItem(KEY, JSON.stringify({ token, user }))
}

export function clearSession() {
  localStorage.removeItem(KEY)
}

export const getToken = () => getSession()?.token ?? null
export const getUser = () => getSession()?.user ?? null
export const isLoggedIn = () => Boolean(getToken())
export const isAdmin = () => getUser()?.role === 'admin'
