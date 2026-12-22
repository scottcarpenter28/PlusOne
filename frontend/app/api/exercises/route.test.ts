/**
 * Tests for GET /api/exercises proxy.
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { GET, POST } from './route'

const BACKEND_URL = 'http://localhost:8000'

beforeEach(() => {
  vi.stubGlobal('fetch', vi.fn())
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('GET /api/exercises', () => {
  it('forwards the Authorization header to the backend', async () => {
    const mockRes = Promise.resolve({
      ok: true,
      status: 200,
      json: () => Promise.resolve([]),
    })
    vi.mocked(global.fetch).mockReturnValue(mockRes as never)

    await GET(
      new Request(`${BACKEND_URL}/api/exercises`, {
        headers: { Authorization: 'Bearer test-token' },
      }),
    )

    expect(global.fetch).toHaveBeenCalledWith(
      `${BACKEND_URL}/api/exercises`,
      expect.objectContaining({
        headers: { Authorization: 'Bearer test-token' },
      }),
    )
  })

  it('returns the backend response body unchanged', async () => {
    const mockData = [{ id: '1', name: 'Bench Press' }]
    const mockRes = Promise.resolve({
      ok: true,
      status: 200,
      json: () => Promise.resolve(mockData),
    })
    vi.mocked(global.fetch).mockReturnValue(mockRes as never)

    const response = await GET(
      new Request(`${BACKEND_URL}/api/exercises`, {
        headers: { Authorization: 'Bearer test-token' },
      }),
    )

    expect(response.status).toBe(200)
    const body = await response.json()
    expect(body).toEqual(mockData)
  })

  it('returns the backend status code when non-2xx', async () => {
    const mockRes = Promise.resolve({
      ok: false,
      status: 403,
      json: () => Promise.resolve({ error: 'Forbidden' }),
    })
    vi.mocked(global.fetch).mockReturnValue(mockRes as never)

    const response = await GET(
      new Request(`${BACKEND_URL}/api/exercises`, {
        headers: { Authorization: 'Bearer bad-token' },
      }),
    )

    expect(response.status).toBe(403)
  })
})

// --- POST ---

describe('POST /api/exercises', () => {
  it('forwards the Authorization header to the backend', async () => {
    const mockRes = Promise.resolve({
      ok: true,
      status: 201,
      json: () => Promise.resolve({ id: 'new-1', name: 'Bench Press' }),
    })
    vi.mocked(global.fetch).mockReturnValue(mockRes as never)

    await POST(
      new Request(`${BACKEND_URL}/api/exercises`, {
        method: 'POST',
        headers: { Authorization: 'Bearer test-token', 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: 'Bench Press', tags: ['chest'] }),
      }),
    )

    expect(global.fetch).toHaveBeenCalledWith(
      `${BACKEND_URL}/api/exercises`,
      expect.objectContaining({
        method: 'POST',
        headers: { Authorization: 'Bearer test-token', 'Content-Type': 'application/json' },
      }),
    )
  })

  it('forwards the request body to the backend', async () => {
    const mockRes = Promise.resolve({
      ok: true,
      status: 201,
      json: () => Promise.resolve({ id: 'new-1', name: 'Squat' }),
    })
    vi.mocked(global.fetch).mockReturnValue(mockRes as never)

    await POST(
      new Request(`${BACKEND_URL}/api/exercises`, {
        method: 'POST',
        headers: { Authorization: 'Bearer test-token', 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: 'Squat', tags: ['legs', 'compound'] }),
      }),
    )

    const callArgs = vi.mocked(global.fetch).mock.calls[0]
    const body = JSON.parse((callArgs?.[1] as Record<string, unknown>)?.body as string)
    expect(body).toEqual({ name: 'Squat', tags: ['legs', 'compound'] })
  })

  it('returns the backend response status and body', async () => {
    const mockData = { id: 'new-2', name: 'Bench Press', created_at: '2025-01-16T00:00:00Z' }
    const mockRes = Promise.resolve({
      ok: true,
      status: 201,
      json: () => Promise.resolve(mockData),
    })
    vi.mocked(global.fetch).mockReturnValue(mockRes as never)

    const response = await POST(
      new Request(`${BACKEND_URL}/api/exercises`, {
        method: 'POST',
        headers: { Authorization: 'Bearer test-token', 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: 'Bench Press', tags: ['chest'] }),
      }),
    )

    expect(response.status).toBe(201)
    const body = await response.json()
    expect(body).toEqual(mockData)
  })
})
