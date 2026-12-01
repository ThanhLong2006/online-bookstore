import { create } from 'zustand'
import type { AuthResponse, ProfileResponse } from '../types/auth'
import {
  AUTH_EXPIRED_EVENT,
  apiFetch,
  getAccessToken,
  setAccessToken,
  tryRefreshToken,
} from '../services/api/http'

interface AuthState {
  user: ProfileResponse | null
  isLoading: boolean
  isInitialized: boolean
  login: (email: string, password: string) => Promise<ProfileResponse>
  register: (email: string, fullName: string, password: string) => Promise<void>
  verifyEmail: (token: string) => Promise<void>
  logout: () => Promise<void>
  initAuth: () => Promise<void>
  refreshProfile: () => Promise<ProfileResponse | null>
  setUser: (user: ProfileResponse | null) => void
}

let initPromise: Promise<void> | null = null

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  isLoading: false,
  isInitialized: false,

  login: async (email: string, password: string) => {
    set({ isLoading: true })
    try {
      const auth = await apiFetch<AuthResponse>('/api/auth/login', {
        method: 'POST',
        body: { email: email.trim(), password },
        skipAuthRefresh: true,
      })
      setAccessToken(auth.accessToken)
      const profile = await apiFetch<ProfileResponse>('/api/auth/profile', {
        method: 'GET',
      })
      set({ user: profile, isInitialized: true, isLoading: false })
      return profile
    } catch (err) {
      setAccessToken(null)
      set({ isLoading: false })
      throw err
    }
  },

  register: async (email: string, fullName: string, password: string) => {
    set({ isLoading: true })
    try {
      await apiFetch<void>('/api/auth/register', {
        method: 'POST',
        body: {
          email: email.trim(),
          fullName: fullName.trim(),
          password,
        },
        skipAuthRefresh: true,
      })
    } finally {
      set({ isLoading: false })
    }
  },

  verifyEmail: async (token: string) => {
    await apiFetch<void>('/api/auth/verify-email', {
      method: 'POST',
      body: { token },
      skipAuthRefresh: true,
    })
  },

  logout: async () => {
    try {
      await apiFetch<void>('/api/auth/logout', {
        method: 'POST',
        skipAuthRefresh: true,
      })
    } catch {
      // Clear local state even if backend logout fails (e.g. token already expired)
    } finally {
      setAccessToken(null)
      set({ user: null, isInitialized: true })
    }
  },

  initAuth: async () => {
    if (initPromise) return initPromise
    initPromise = (async () => {
      set({ isLoading: true })
      try {
        let token = getAccessToken()
        if (!token) {
          token = await tryRefreshToken()
        }
        if (!token) {
          set({ user: null, isInitialized: true, isLoading: false })
          return
        }
        const profile = await apiFetch<ProfileResponse>('/api/auth/profile', {
          method: 'GET',
        })
        set({ user: profile, isInitialized: true, isLoading: false })
      } catch {
        setAccessToken(null)
        set({ user: null, isInitialized: true, isLoading: false })
      } finally {
        initPromise = null
      }
    })()
    return initPromise
  },

  refreshProfile: async () => {
    try {
      const profile = await apiFetch<ProfileResponse>('/api/auth/profile', {
        method: 'GET',
      })
      set({ user: profile })
      return profile
    } catch {
      return null
    }
  },

  setUser: (user) => set({ user }),
}))

if (typeof window !== 'undefined') {
  window.addEventListener(AUTH_EXPIRED_EVENT, () => {
    setAccessToken(null)
    useAuthStore.getState().setUser(null)
  })
}
