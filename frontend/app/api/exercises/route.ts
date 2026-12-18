/**
 * GET /api/exercises — proxies to the FastAPI backend.
 */

// Resolve backend base URL for proxying.
// BACKEND_URL set by docker-compose; falls back to localhost for standalone dev.
const BACKEND_BASE = process.env.BACKEND_URL || "http://localhost:8000";

export async function GET(request: Request) {
  const authHeader = request.headers.get("Authorization");

  const res = await fetch(`${BACKEND_BASE}/api/exercises`, {
    method: "GET",
    headers: {
      ...(authHeader ? { Authorization: authHeader } : {}),
    },
  });

  const data = await res.json();

  return new Response(JSON.stringify(data), {
    status: res.status,
    headers: { "Content-Type": "application/json" },
  });
}

// --- POST ---

export async function POST(request: Request) {
  const authHeader = request.headers.get("Authorization");
  const body = await request.json();

  const res = await fetch(`${BACKEND_BASE}/api/exercises`, {
    method: "POST",
    headers: {
      ...(authHeader ? { Authorization: authHeader } : {}),
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });

  const data = await res.json();

  return new Response(JSON.stringify(data), {
    status: res.status,
    headers: { "Content-Type": "application/json" },
  });
}
