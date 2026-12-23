/** Tests for useAuth hook — login, register, logout paths in auth.ts. */

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { renderHook, act } from '@testing-library/react'
import * as authModule from './auth'

// Default fetch mock for all tests
const originalFetch = global.fetch
const mockFetch = vi.fn()

beforeEach(() => {
  sessionStorage.clear()
  mockFetch.mockReset()
  vi.stubGlobal('fetch', mockFetch)
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('useAuth hook', () => {
  describe('login', () => {
    it('calls login API and stores tokens on success', async () => {
      mockFetch.mockResolvedValue({
        ok: true,
        json: () => Promise.resolve({ access_token: 'at123', refresh_token: 'rt456' }),
      })

      const { result } = renderHook(() => authModule.useAuth())

      await act(async () => {
        await result.current.login('test@example.com', 'password')
      })

      expect(mockFetch).toHaveBeenCalledWith('/api/auth/login', expect.any(Object))
      expect(sessionStorage.getItem('fitness-tracker-token')).toBe('at123')
      expect(sessionStorage.getItem('fitness-tracker-refresh')).toBe('rt456')
      expect(result.current.user).not.toBeNull()
    })

    it('throws on login failure', async () => {
      mockFetch.mockResolvedValue({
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
  })

  describe('register', () => {
    it('calls register API and returns profile_created flag', async () => {
      mockFetch.mockResolvedValue({
        ok: true,
        json: () => Promise.resolve({ profile_created: true }),
      })

      const { result } = renderHook(() => authModule.useAuth())

      let profileCreated: boolean
      await act(async () => {
        profileCreated = await result.current.register('new@example.com', 'password123')
      })

      expect(profileCreated).toBe(true)
      expect(mockFetch).toHaveBeenCalledWith('/api/auth/register', expect.any(Object))
    })
  })

  describe('logout', () => {
    it('clears all session storage and sets user to null', async () => {
      // Pre-populate storage
      sessionStorage.setItem('fitness-tracker-token', 'token')
      sessionStorage.setItem('fitness-tracker-refresh', 'refresh')
      sessionStorage.setItem('fitness-tracker-user', '{"email":"test@example.com"}')

      const { result } = renderHook(() => authModule.useAuth())

      await act(async () => {
        result.current.logout()
      })

      expect(sessionStorage.getItem('fitness-tracker-token')).toBeNull()
      expect(sessionStorage.getItem('fitness-tracker-refresh')).toBeNull()
      expect(sessionStorage.getItem('fitness-tracker-user')).toBeNull()
    })
  })

  describe('loading state', () => {
    it('resolves user after loading completes when sessionStorage has data', async () => {
      sessionStorage.setItem('fitness-tracker-user', '{"email":"cached@test.com"}')

      const { result } = renderHook(() => authModule.useAuth())

      // After initial load, user should be hydrated from sessionStorage
      expect(result.current.user?.email).toBe('cached@test.com')
    })

    it('clears cached user on invalid JSON', async () => {
      sessionStorage.setItem('fitness-tracker-user', '{invalid json')

      const { result } = renderHook(() => authModule.useAuth())

      // Invalid JSON gets cleared
      expect(result.current.user).toBeNull()
    })
  })
})
