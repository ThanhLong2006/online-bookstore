export type UserRole = 'USER' | 'STAFF' | 'LIBRARIAN' | 'ADMIN'

export interface ProfileResponse {
  id: number
  email: string
  fullName: string
  role: UserRole
  emailVerified: boolean
  phone?: string | null
  avatarUrl?: string | null
  gender?: string | null
  birthDate?: string | null
}

export interface AuthResponse {
  accessToken: string
  refreshToken: string
  tokenType: string
}

export const STAFF_ROLES: UserRole[] = ['ADMIN', 'STAFF', 'LIBRARIAN']

export function isStaffRole(role?: UserRole | null): boolean {
  return Boolean(role && STAFF_ROLES.includes(role))
}
