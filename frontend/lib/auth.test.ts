import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { renderHook, act } from '@testing-library/react'
import * as authModule from './auth'

// Shared fetch mock — each test can override via mockFetch.mockResolvedValue(...)
const mockFetch = vi.fn()

beforeEach(() => {
  sessionStorage.clear()
  mockFetch.mockReset()
  // Default: success response for login/register API calls
  mockFetch.mockResolvedValue({
    ok: true,
    status: 200,
    json: () => Promise.resolve({ access_token: 'at123', refresh_token: 'rt456' }),
  })
  vi.stubGlobal('fetch', mockFetch)
})

afterEach(() => {
  vi.unstubAllGlobals()
})

// ---- getAccessToken ----

describe('getAccessToken', () => {
  it('returns the stored token', () => {
    sessionStorage.setItem('fitness-tracker-token', 'abc123')
    expect(authModule.getAccessToken()).toBe('abc123')
  })

  it('returns null when no token is stored', () => {
    expect(authModule.getAccessToken()).toBe(null)
  })
})

// ---- storeToken / clearToken ----

describe('storeToken / clearToken', () => {
  beforeEach(() => {
    // Clean slate
    sessionStorage.clear()
  })

  it('stores a token and makes it retrievable', () => {
    authModule.storeToken('new-token')
    expect(authModule.getAccessToken()).toBe('new-token')
  })

  it('clears all auth tokens', () => {
    sessionStorage.setItem('fitness-tracker-token', 'old')
    sessionStorage.setItem('fitness-tracker-refresh', 'refresh-old')
    sessionStorage.setItem('fitness-tracker-user', '{"email":"old@example.com"}')

    authModule.clearToken()
    expect(sessionStorage.getItem('fitness-tracker-token')).toBe(null)
    expect(sessionStorage.getItem('fitness-tracker-refresh')).toBe(null)
    expect(sessionStorage.getItem('fitness-tracker-user')).toBe(null)
  })

  it('handles clear when keys were never set', () => {
    authModule.clearToken()
    expect(authModule.getAccessToken()).toBe(null)
  })
})

// ---- fetchProfile (function only, no useAuth dependency) ----

describe('fetchProfile', () => {
  beforeEach(() => {
    sessionStorage.setItem('fitness-tracker-token', 'test-token')
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    sessionStorage.removeItem('fitness-tracker-token')
  })

  it('returns null when no access token is present', async () => {
    sessionStorage.removeItem('fitness-tracker-token')
    const result = await authModule.fetchProfile()
    expect(result).toBe(null)
  })

  it('returns the profile data when API returns ok', async () => {
    mockFetch.mockResolvedValue({
      ok: true,
      json: () => Promise.resolve({ weight_unit: 'KG', distance_unit: 'KM' }),
    })

    const result = await authModule.fetchProfile()
    expect(result).toEqual({ weight_unit: 'KG', distance_unit: 'KM' })
  })

  it('returns null when API returns not ok', async () => {
    mockFetch.mockResolvedValue({
      ok: false,
      status: 401,
    })

    const result = await authModule.fetchProfile()
    expect(result).toBe(null)
  })
})

// ---- getRefreshToken / storeRefreshToken ----

describe('getRefreshToken / storeRefreshToken', () => {
  beforeEach(() => {
    sessionStorage.clear()
  })

  it('stores and retrieves the refresh token', () => {
    authModule.storeRefreshToken('refresh-xyz')
    expect(authModule.getRefreshToken()).toBe('refresh-xyz')
  })

  it('returns null when no refresh token is stored', () => {
    expect(authModule.getRefreshToken()).toBe(null)
  })
})

// ---- useAuth hook — login, register, logout paths ----

describe('useAuth hook', () => {
  describe('login', () => {
    it('calls login API and stores tokens on success', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve({ access_token: 'at123', refresh_token: 'rt456' }),
      })
      // Second call (fetchAuthenticated for /api/auth/me)
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve({ id: 'u1', email: 'test@test.com' }),
      })
      // Third call (fetchProfile)
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve({ weight_unit: 'LB', distance_unit: 'MI' }),
      })

      const { result } = renderHook(() => authModule.useAuth())

      await act(async () => {
        await result.current.login('test@test.com', 'password')
      })

      expect(mockFetch).toHaveBeenCalledWith('/api/auth/login', expect.any(Object))
      expect(sessionStorage.getItem('fitness-tracker-token')).toBe('at123')
      expect(sessionStorage.getItem('fitness-tracker-refresh')).toBe('rt456')
      expect(result.current.user?.email).toBe('test@test.com')
    })

    it('throws on login failure', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 401,
      })

      const { result } = renderHook(() => authModule.useAuth())

      await expect(
        act(async () => {
          await result.current.login('bad@example.com', 'wrong')
        }),
      ).rejects.toThrow('Login failed')
    })

    it('clears tokens and throws when /api/auth/me fails after login', async () => {
      // Login succeeds
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve({ access_token: 'at123', refresh_token: 'rt456' }),
      })
      // Auth/me fails
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 500,
      })

      const { result } = renderHook(() => authModule.useAuth())

      await expect(
        act(async () => {
          await result.current.login('test@test.com', 'password')
        }),
      ).rejects.toThrow('Could not fetch user profile after login')

      // Tokens should be cleared on failure
      expect(sessionStorage.getItem('fitness-tracker-token')).toBeNull()
    })

    it('merges profile preferences into user object when available', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve({ access_token: 'at123', refresh_token: 'rt456' }),
      })
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve({ id: 'u1', email: 'test@test.com' }),
      })
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve({ weight_unit: 'KG', distance_unit: 'KM' }),
      })

      const { result } = renderHook(() => authModule.useAuth())

      await act(async () => {
        await result.current.login('test@test.com', 'password')
      })

      expect(result.current.user?.weight_unit).toBe('KG')
      expect(result.current.user?.distance_unit).toBe('KM')
    })
  })

  describe('register', () => {
    it('calls register API and returns profile_created flag', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: () => Promise.resolve({ profile_created: true }),
      })

      const { result } = renderHook(() => authModule.useAuth())

      let profileCreated: boolean | undefined
      await act(async () => {
        profileCreated = await result.current.register('new@test.com', 'password123')
      })

      expect(profileCreated).toBe(true)
    })

    it('throws with error body on register failure', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: false,
        status: 409,
        text: () => Promise.resolve('Email already registered'),
      })

      const { result } = renderHook(() => authModule.useAuth())

      await expect(
        act(async () => {
          await result.current.register('existing@test.com', 'password')
        }),
      ).rejects.toThrow('Email already registered')
    })
  })

  describe('logout', () => {
    it('clears all session storage and sets user to null', async () => {
      sessionStorage.setItem('fitness-tracker-token', 'token')
      sessionStorage.setItem('fitness-tracker-refresh', 'refresh')
      sessionStorage.setItem('fitness-tracker-user', '{"email":"test@test.com"}')

      const { result } = renderHook(() => authModule.useAuth())

      await act(async () => {
        result.current.logout()
      })

      expect(sessionStorage.getItem('fitness-tracker-token')).toBeNull()
      expect(sessionStorage.getItem('fitness-tracker-refresh')).toBeNull()
      expect(sessionStorage.getItem('fitness-tracker-user')).toBeNull()
    })
  })

  describe('hydration from sessionStorage', () => {
    it('hydrates user from cached session on mount', async () => {
      sessionStorage.setItem(
        'fitness-tracker-user',
        '{"email":"cached@test.com","id":"u2"}',
      )

      const { result } = renderHook(() => authModule.useAuth())

      // useEffect runs synchronously in test environment
      expect(result.current.user?.email).toBe('cached@test.com')
    })

    it('clears cached user on invalid JSON and sets null', async () => {
      sessionStorage.setItem('fitness-tracker-user', '{invalid json}')

      const { result } = renderHook(() => authModule.useAuth())

      expect(result.current.user).toBeNull()
    })
  })
})
