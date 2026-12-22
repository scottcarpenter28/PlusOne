/**
 * Shared auth helpers: store/retrieve tokens, authenticated fetch,
 * and a React hook that exposes the current user + login/logout.
 */

import { useState, useEffect, useCallback } from 'react'

const TOKEN_KEY = 'fitness-tracker-token'
const REFRESH_TOKEN_KEY = 'fitness-tracker-refresh'
const USER_KEY = 'fitness-tracker-user'

// ---- Token storage ----

export function getAccessToken(): string | null {
  if (typeof window === 'undefined') return null
  return sessionStorage.getItem(TOKEN_KEY)
}

export function storeToken(token: string): void {
  if (typeof window === 'undefined') return
  sessionStorage.setItem(TOKEN_KEY, token)
}

export function getRefreshToken(): string | null {
  if (typeof window === 'undefined') return null
  return sessionStorage.getItem(REFRESH_TOKEN_KEY)
}

export function storeRefreshToken(token: string): void {
  if (typeof window === 'undefined') return
  sessionStorage.setItem(REFRESH_TOKEN_KEY, token)
}

export function clearToken(): void {
  if (typeof window === 'undefined') return
  sessionStorage.removeItem(TOKEN_KEY)
  sessionStorage.removeItem(REFRESH_TOKEN_KEY)
  sessionStorage.removeItem(USER_KEY)
}

// ---- Authenticated fetch wrapper ----

// Track whether we're already refreshing to avoid duplicate requests
let isRefreshing = false
interface QueuedItem {
  resolve: (value: Response) => void
  reject: (error: Error) => void
  path: string
  options: RequestInit | undefined
}
let failedQueue: QueuedItem[] = []

function processQueue(error: Error | null, token: string | null = null): void {
  failedQueue.forEach((prom) => {
    if (error) {
      prom.reject(error)
    } else if (token && prom.options) {
      const headers: Record<string, string> = { ...(prom.options.headers as Record<string, string> || {}) }
      headers['Authorization'] = `Bearer ${token}`
      fetchAuthenticated(prom.path, { ...prom.options, headers }).then(prom.resolve).catch(prom.reject)
    } else if (token) {
      const headers: Record<string, string> = {}
      headers['Authorization'] = `Bearer ${token}`
      fetchAuthenticated(prom.path, { headers }).then(prom.resolve).catch(prom.reject)
    }
  })
  failedQueue = []
}

async function fetchAuthenticated(path: string, options: RequestInit = {}): Promise<Response> {
  const token = getAccessToken()
  const headers: Record<string, string> = {
    ...(options.headers as Record<string, string> | undefined),
  }

  if (token) {
    headers['Authorization'] = `Bearer ${token}`
  }

  // Default content-type for POST/PUT/PATCH with JSON body
  if (options.body && typeof options.body === 'string') {
    headers['Content-Type'] = 'application/json'
  }

  const res = await fetch(path, { ...options, headers })

  // If 401 and we have a refresh token, try to refresh
  if (res.status === 401 && getRefreshToken()) {
    // If someone else is already refreshing, queue this request
    if (!isRefreshing) {
      isRefreshing = true

      const refreshTokenValue = getRefreshToken()
      try {
        const refreshRes = await fetch('/api/auth/refresh', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ refresh_token: refreshTokenValue }),
        })

        if (!refreshRes.ok) throw new Error('Refresh failed')

        const data = await refreshRes.json() as { access_token: string; refresh_token: string }

        storeToken(data.access_token)
        storeRefreshToken(data.refresh_token)

        processQueue(null, data.access_token)
      } catch (err) {
        // Refresh failed — clear everything and redirect to login
        clearToken()
        processQueue(err instanceof Error ? err : new Error('Auth refresh failed'))
      } finally {
        isRefreshing = false
      }

      return Promise.reject(new Error('401 Unauthorized'))
    }

    // Someone else is refreshing — queue the request
    return new Promise((resolve, reject) => {
      failedQueue.push({ resolve, reject, path, options })
    })
  }

  return res
}

// ---- Types ----

export interface UserPayload {
  id: string
  email: string
  created_at: string
  /** User profile preferences (populated via fetchProfile after login). */
  weight_unit?: 'LB' | 'KG'
  distance_unit?: 'MI' | 'KM'
}

// ---- React hook ----

export function useAuth() {
  const [user, setUser] = useState<UserPayload | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    // Hydrate user from sessionStorage on mount
    const storedUser = sessionStorage.getItem(USER_KEY)
    if (storedUser) {
      try {
        setUser(JSON.parse(storedUser))
      } catch {
        clearToken()
      }
    }
    setLoading(false)
  }, [])

  /** Log in and persist the user profile. Returns true if a profile was already created during register. */
  const login = useCallback(async (email: string, password: string): Promise<boolean> => {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    })

    if (!res.ok) {
      throw new Error('Login failed')
    }

    const data = (await res.json()) as { access_token: string; refresh_token: string }
    storeToken(data.access_token)
    storeRefreshToken(data.refresh_token)

    // Fetch and cache the user profile
    const userRes = await fetchAuthenticated('/api/auth/me')
    if (!userRes.ok) {
      clearToken()
      throw new Error('Could not fetch user profile after login')
    }

    let userData = (await userRes.json()) as UserPayload

    // Fetch profile preferences and merge them into the cached user object
    const profile = await fetchProfile()
    if (profile) {
      userData = {
        ...userData,
        weight_unit: profile.weight_unit as 'LB' | 'KG',
        distance_unit: profile.distance_unit as 'MI' | 'KM',
      }
    }

    sessionStorage.setItem(USER_KEY, JSON.stringify(userData))
    setUser(userData)
    return false // existing user — no profile_created flag
  }, [])

  /** Register a new user. Returns true if the default profile was auto-created (always true). */
  const register = useCallback(async (email: string, password: string): Promise<boolean> => {
    const res = await fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password }),
    })

    if (!res.ok) {
      const errText = await res.text().catch(() => '')
      throw new Error(errText || 'Registration failed')
    }

    const data = (await res.json()) as { user: UserPayload; profile_created: boolean }
    return data.profile_created // true when register auto-created the profile
  }, [])

  /** Log out and clear persisted state. */
  const logout = useCallback(() => {
    clearToken()
    setUser(null)
  }, [])

  return { user, login, register, logout, loading }
}

/**
 * Fetch the authenticated user's profile.
 * Call from the client after login to check whether a profile exists.
 */
export async function fetchProfile(): Promise<{
  weight_unit: string
  distance_unit: string
} | null> {
  const token = getAccessToken()
  if (!token) return null

  const res = await fetchAuthenticated('/api/user/profile')
  if (!res.ok) return null

  return res.json() as Promise<{ weight_unit: string; distance_unit: string }>
}
