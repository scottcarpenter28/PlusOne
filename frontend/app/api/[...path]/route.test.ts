/**
 * Tests for the catch-all /api/* proxy (app/api/[...path]/route.ts).
 *
 * Mirrors the assertions in app/api/exercises/route.test.ts, plus the two
 * regressions this fix exists for:
 *   - the /api prefix must survive (the old next.config rewrite stripped it), and
 *   - the backend base URL comes from BACKEND_URL at runtime, not a baked build.
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { GET, POST, PUT, PATCH, DELETE } from './route'

// BACKEND_URL is unset under vitest, so the route uses its localhost fallback —
// exactly what happens in `next dev` without docker-compose.
const BACKEND_BASE = 'http://localhost:8000'
const FRONTEND_ORIGIN = 'http://localhost:3000'

/** A fake backend Response shaped the way the proxy consumes one. */
function backendResponse(status = 200, body: unknown = {}, contentType: string | null = 'application/json') {
  const bytes = new TextEncoder().encode(JSON.stringify(body))
  return {
    ok: status >= 200 && status < 300,
    status,
    headers: {
      get: (name: string) =>
        contentType !== null && name.toLowerCase() === 'content-type' ? contentType : null,
    },
    arrayBuffer: () => Promise.resolve(bytes.slice().buffer as ArrayBuffer),
    json: () => Promise.resolve(body),
  }
}

beforeEach(() => {
  vi.stubGlobal('fetch', vi.fn())
})

afterEach(() => {
  vi.unstubAllGlobals()
})

function mockBackend(res: ReturnType<typeof backendResponse>) {
  vi.mocked(global.fetch).mockReturnValue(Promise.resolve(res) as never)
}

describe('GET /api/* (catch-all proxy)', () => {
  it('forwards the /api prefix to the backend (regression: the rewrite stripped it)', async () => {
    mockBackend(backendResponse(200, { id: 'me' }))

    await GET(new Request(`${FRONTEND_ORIGIN}/api/auth/me`, {
      headers: { Authorization: 'Bearer test-token' },
    }))

    // The backend mounts routers under /api/... — it must receive /api/auth/me,
    // not /auth/me.
    expect(global.fetch).toHaveBeenCalledWith(
      `${BACKEND_BASE}/api/auth/me`,
      expect.objectContaining({ method: 'GET' }),
    )
  })

  it('forwards the Authorization header', async () => {
    mockBackend(backendResponse(200, { id: 'me' }))

    await GET(new Request(`${FRONTEND_ORIGIN}/api/auth/me`, {
      headers: { Authorization: 'Bearer test-token' },
    }))

    expect(global.fetch).toHaveBeenCalledWith(
      `${BACKEND_BASE}/api/auth/me`,
      expect.objectContaining({
        headers: expect.objectContaining({ Authorization: 'Bearer test-token' }),
      }),
    )
  })

  it('preserves the query string', async () => {
    mockBackend(backendResponse(200, []))

    await GET(new Request(`${FRONTEND_ORIGIN}/api/exercises/42/records?limit=10&offset=5`))

    expect(global.fetch).toHaveBeenCalledWith(
      `${BACKEND_BASE}/api/exercises/42/records?limit=10&offset=5`,
      expect.objectContaining({ method: 'GET' }),
    )
  })

  it('returns the backend status and body', async () => {
    const mockData = { id: '1', name: 'Bench Press' }
    mockBackend(backendResponse(200, mockData))

    const response = await GET(new Request(`${FRONTEND_ORIGIN}/api/exercises/1`))

    expect(response.status).toBe(200)
    expect(await response.json()).toEqual(mockData)
  })

  it('passes through a non-2xx backend status', async () => {
    mockBackend(backendResponse(401, { detail: 'Not authenticated' }))

    const response = await GET(new Request(`${FRONTEND_ORIGIN}/api/auth/me`))

    expect(response.status).toBe(401)
  })
})

describe('POST /api/* (catch-all proxy)', () => {
  it('forwards the /api prefix for auth routes', async () => {
    mockBackend(backendResponse(201, { id: 'new' }))

    await POST(
      new Request(`${FRONTEND_ORIGIN}/api/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'a@b.com', password: 'secret' }),
      }),
    )

    expect(global.fetch).toHaveBeenCalledWith(
      `${BACKEND_BASE}/api/auth/register`,
      expect.objectContaining({ method: 'POST' }),
    )
  })

  it('forwards the request body and Content-Type', async () => {
    mockBackend(backendResponse(201, { id: 'new' }))

    const payload = { email: 'a@b.com', password: 'secret' }
    await POST(
      new Request(`${FRONTEND_ORIGIN}/api/auth/register`, {
        method: 'POST',
        headers: { Authorization: 'Bearer t', 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      }),
    )

    const init = vi.mocked(global.fetch).mock.calls[0]?.[1] as RequestInit
    expect(init?.method).toBe('POST')
    expect(init?.headers).toMatchObject({
      Authorization: 'Bearer t',
      'Content-Type': 'application/json',
    })
    // The body is buffered as an ArrayBuffer; decode it back to the original.
    const decoded = JSON.parse(new TextDecoder().decode(init?.body as ArrayBuffer))
    expect(decoded).toEqual(payload)
  })
})

describe('non-GET methods pass through', () => {
  it('PUT forwards method, path, and body (exercise edit)', async () => {
    mockBackend(backendResponse(200, { id: '1', name: 'Updated' }))

    await PUT(
      new Request(`${FRONTEND_ORIGIN}/api/exercises/1`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: 'Updated' }),
      }),
    )

    expect(global.fetch).toHaveBeenCalledWith(
      `${BACKEND_BASE}/api/exercises/1`,
      expect.objectContaining({ method: 'PUT' }),
    )
  })

  it('PATCH forwards method and path (record update)', async () => {
    mockBackend(backendResponse(200, { id: '2', value: 5 }))

    await PATCH(
      new Request(`${FRONTEND_ORIGIN}/api/exercises/1/records/2`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ value: 5 }),
      }),
    )

    expect(global.fetch).toHaveBeenCalledWith(
      `${BACKEND_BASE}/api/exercises/1/records/2`,
      expect.objectContaining({ method: 'PATCH' }),
    )
  })

  it('DELETE forwards method and path', async () => {
    mockBackend(backendResponse(204))

    await DELETE(new Request(`${FRONTEND_ORIGIN}/api/exercises/1`, { method: 'DELETE' }))

    expect(global.fetch).toHaveBeenCalledWith(
      `${BACKEND_BASE}/api/exercises/1`,
      expect.objectContaining({ method: 'DELETE' }),
    )
  })
})

describe('204 No Content', () => {
  it('passes through 204 without reading a body', async () => {
    // Simulate the worst case: if the proxy tried to read a body from a 204
    // (which has none), this mock would throw. A correct proxy never gets here.
    const mockRes = {
      ok: true,
      status: 204,
      headers: { get: () => null },
      arrayBuffer: () => {
        throw new Error('arrayBuffer must not be called for a 204 response')
      },
    }
    vi.mocked(global.fetch).mockReturnValue(Promise.resolve(mockRes) as never)

    const response = await DELETE(
      new Request(`${FRONTEND_ORIGIN}/api/exercises/1/records/2`, { method: 'DELETE' }),
    )

    expect(response.status).toBe(204)
    expect(response.body).toBeNull()
  })
})
