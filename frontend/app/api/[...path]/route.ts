/**
 * Catch-all API proxy — forwards any /api/* request to the FastAPI backend.
 *
 * This replaces the `rewrites()` block that used to live in next.config.ts.
 * Rewrites are resolved by `next build` and frozen into
 * `.next/routes-manifest.json` at BUILD time, so the backend URL was baked
 * with whatever `NEXT_PUBLIC_API_URL` happened to be in the Docker builder
 * (usually nothing → the `http://localhost:8000` fallback). In the prod image
 * that meant every /api/* path without a dedicated route handler (auth, user,
 * exercise edit/delete, records) dialed localhost:8000 *inside the frontend
 * container* → ECONNREFUSED.
 *
 * Route-handler module code is bundled but only executed when the server
 * STARTS, so `BACKEND_URL` here is read at runtime — correct in both
 * `next dev` (unset → localhost fallback) and the prod image (set by
 * docker-compose → http://backend:8000).
 *
 * The request's real pathname is forwarded verbatim, so the `/api` prefix is
 * preserved (the backend mounts its routers under `/api/...`). The specific
 * handler at app/api/exercises/route.ts still takes precedence for
 * /api/exercises; everything else lands here.
 */

// Resolve backend base URL for proxying.
// BACKEND_URL set by docker-compose; falls back to localhost for standalone dev.
const BACKEND_BASE = process.env.BACKEND_URL || 'http://localhost:8000'

async function proxy(request: Request): Promise<Response> {
  const url = new URL(request.url)
  const target = `${BACKEND_BASE}${url.pathname}${url.search}`

  // Forward only the headers the backend cares about (avoid hop-by-hop headers).
  const headers: Record<string, string> = {}
  const authHeader = request.headers.get('Authorization')
  if (authHeader) headers.Authorization = authHeader
  const contentType = request.headers.get('Content-Type')
  if (contentType) headers['Content-Type'] = contentType

  const init: RequestInit = { method: request.method, headers }
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    // Buffer the body (small JSON payloads) — no streaming/duplex needed.
    init.body = await request.arrayBuffer()
  }

  const res = await fetch(target, init)

  // 204 No Content must not carry a body; pass everything else through.
  const body = res.status === 204 ? null : await res.arrayBuffer()
  const responseHeaders: Record<string, string> = {}
  if (body !== null) {
    const resContentType = res.headers.get('Content-Type')
    if (resContentType) responseHeaders['Content-Type'] = resContentType
  }

  return new Response(body, { status: res.status, headers: responseHeaders })
}

export async function GET(request: Request): Promise<Response> {
  return proxy(request)
}

export async function POST(request: Request): Promise<Response> {
  return proxy(request)
}

export async function PUT(request: Request): Promise<Response> {
  return proxy(request)
}

export async function PATCH(request: Request): Promise<Response> {
  return proxy(request)
}

export async function DELETE(request: Request): Promise<Response> {
  return proxy(request)
}
