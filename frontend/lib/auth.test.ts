import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import * as authModule from './auth'

// jsdom has a real sessionStorage; we verify behavior through it.
describe('getAccessToken', () => {
  beforeEach(() => {
    sessionStorage.clear()
  })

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
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        json: () => Promise.resolve({ weight_unit: 'KG', distance_unit: 'KM' }),
      }),
    )

    const result = await authModule.fetchProfile()
    expect(result).toEqual({ weight_unit: 'KG', distance_unit: 'KM' })
  })

  it('returns null when API returns not ok', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: false,
        status: 401,
      }),
    )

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
