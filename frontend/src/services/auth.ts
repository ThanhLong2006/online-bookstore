export type UserRole = 'user' | 'admin'

export type AuthUser = {
  name: string
  email: string
  role: UserRole
  avatarUrl?: string
}

export type RegisteredAccountSummary = {
  name: string
  email: string
  role: UserRole
  joinedAt?: string
  phone?: string
}

const USER_KEY = 'qls_user'
export const USERS_KEY = 'qls_users'
const AUTH_EVENT = 'qls_auth_change'

export function getAuthUser(): AuthUser | null {
  try {
    const raw = localStorage.getItem(USER_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as any
    if (!parsed || typeof parsed !== 'object') return null
    if (typeof parsed.name !== 'string' || typeof parsed.email !== 'string') return null
    const role = parsed.role === 'admin' ? 'admin' : 'user'
    return { name: parsed.name, email: parsed.email, role, avatarUrl: parsed.avatarUrl }
  } catch {
    return null
  }
}

export function getRegisteredAccounts(): RegisteredAccountSummary[] {
  try {
    const raw = localStorage.getItem(USERS_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as unknown
    if (!Array.isArray(parsed)) return []
    return parsed
      .filter((u): u is Record<string, unknown> => Boolean(u && typeof u === 'object'))
      .filter((u) => typeof u.email === 'string' && typeof u.name === 'string')
      .map((u) => ({
        name: String(u.name),
        email: String(u.email),
        role: u.role === 'admin' ? 'admin' : 'user',
        joinedAt: typeof u.joinedAt === 'string' ? u.joinedAt : undefined,
        phone: typeof u.phone === 'string' ? u.phone : undefined,
      }))
  } catch {
    return []
  }
}

export function setAuthUser(user: AuthUser) {
  localStorage.setItem(USER_KEY, JSON.stringify(user))
  window.dispatchEvent(new Event(AUTH_EVENT))
}

export function clearAuthUser() {
  localStorage.removeItem(USER_KEY)
  window.dispatchEvent(new Event(AUTH_EVENT))
}

export function onAuthChange(cb: () => void) {
  const handler = () => cb()
  window.addEventListener(AUTH_EVENT, handler)
  window.addEventListener('storage', handler)
  return () => {
    window.removeEventListener(AUTH_EVENT, handler)
    window.removeEventListener('storage', handler)
  }
}

export function inferRoleFromEmail(email: string): UserRole {
  const e = email.trim().toLowerCase()
  if (!e) return 'user'
  if (e.includes('admin')) return 'admin'
  return 'user'
}
