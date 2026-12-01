type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'

export interface ApiErrorPayload {
  timestamp?: string
  status?: number
  error?: string
  message?: string
  errors?: Record<string, string>
}

export type ApiError = {
  status: number
  message: string
  errors?: Record<string, string>
  details?: unknown
}

export class ApiHttpError extends Error {
  status: number
  errors?: Record<string, string>
  payload?: ApiErrorPayload

  constructor(status: number, message: string, payload?: ApiErrorPayload) {
    super(message)
    this.name = 'ApiHttpError'
    this.status = status
    this.errors = payload?.errors
    this.payload = payload
  }
}

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL as string | undefined) ?? ''

export const AUTH_EXPIRED_EVENT = 'qls_auth_expired'

let accessTokenMemory: string | null = null
let refreshPromise: Promise<string | null> | null = null

export function setAccessToken(token: string | null) {
  accessTokenMemory = token
}

export function getAccessToken(): string | null {
  return accessTokenMemory
}

function joinUrl(base: string, path: string) {
  if (!base) return path.startsWith('/') ? path : `/${path}`
  const b = base.endsWith('/') ? base.slice(0, -1) : base
  const p = path.startsWith('/') ? path : `/${path}`
  return `${b}${p}`
}

async function parseJsonSafe(res: Response) {
  const text = await res.text()
  if (!text) return undefined
  try {
    return JSON.parse(text)
  } catch {
    return text
  }
}

export async function tryRefreshToken(): Promise<string | null> {
  if (!refreshPromise) {
    refreshPromise = (async () => {
      try {
        const url = new URL(joinUrl(API_BASE_URL, '/api/auth/refresh-token'), window.location.origin)
        const res = await fetch(url.toString(), {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
          },
          credentials: 'include',
        })
        if (!res.ok) {
          setAccessToken(null)
          return null
        }
        const data = (await res.json()) as { accessToken?: string }
        if (!data?.accessToken) {
          setAccessToken(null)
          return null
        }
        setAccessToken(data.accessToken)
        return data.accessToken
      } catch {
        setAccessToken(null)
        return null
      } finally {
        refreshPromise = null
      }
    })()
  }
  return refreshPromise
}

export interface ApiRequestOptions {
  method?: HttpMethod
  query?: Record<string, string | number | boolean | undefined | null>
  body?: unknown
  token?: string
  skipAuthRefresh?: boolean
  signal?: AbortSignal
}

export async function apiFetch<T>(path: string, opts?: ApiRequestOptions): Promise<T> {
  const method = opts?.method ?? 'GET'
  const url = new URL(joinUrl(API_BASE_URL, path), window.location.origin)

  if (opts?.query) {
    for (const [k, v] of Object.entries(opts.query)) {
      if (v === undefined || v === null || v === '') continue
      url.searchParams.set(k, String(v))
    }
  }

  const executeFetch = async (bearerToken: string | null) => {
    const headers: Record<string, string> = { Accept: 'application/json' }
    if (bearerToken) headers.Authorization = `Bearer ${bearerToken}`
    if (opts?.body !== undefined) headers['Content-Type'] = 'application/json'

    return fetch(url.toString(), {
      method,
      headers,
      credentials: 'include',
      body: opts?.body === undefined ? undefined : JSON.stringify(opts.body),
      signal: opts?.signal,
    })
  }

  const initialToken = opts?.token ?? accessTokenMemory
  let res: Response
  try {
    res = await executeFetch(initialToken)
  } catch (err) {
    if (opts?.signal?.aborted) throw err
    throw new ApiHttpError(0, 'Không thể kết nối đến máy chủ. Vui lòng thử lại sau.')
  }

  if (res.status === 401 && !opts?.skipAuthRefresh && !opts?.token) {
    const newToken = await tryRefreshToken()
    if (newToken) {
      try {
        res = await executeFetch(newToken)
      } catch (err) {
        if (opts?.signal?.aborted) throw err
        throw new ApiHttpError(0, 'Không thể kết nối đến máy chủ. Vui lòng thử lại sau.')
      }
    } else {
      window.dispatchEvent(new Event(AUTH_EXPIRED_EVENT))
    }
  }

  if (!res.ok) {
    const payload = await parseJsonSafe(res)
    const objPayload = payload && typeof payload === 'object' ? (payload as ApiErrorPayload) : undefined
    const message =
      (objPayload?.message ? String(objPayload.message) : undefined) ||
      (typeof payload === 'string' && payload.trim() ? payload : undefined) ||
      res.statusText ||
      `Yêu cầu thất bại (${res.status})`
    throw new ApiHttpError(res.status, message, objPayload)
  }

  if (res.status === 204) {
    return undefined as T
  }

  const data = (await parseJsonSafe(res)) as T
  return data
}

export const apiRequest = apiFetch
