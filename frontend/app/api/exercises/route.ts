/**
 * GET /api/exercises — proxies to the FastAPI backend.
 */

// Prefer BACKEND_URL (for local dev) or fall back to NEXT_PUBLIC_API_URL without "/api" suffix
const BACKEND_URL =
  process.env.BACKEND_URL ||
  (process.env.NEXT_PUBLIC_API_URL ? process.env.NEXT_PUBLIC_API_URL.replace(/\/api\/?$/, "") : "http://localhost:8000");

export async function GET(request: Request) {
  const authHeader = request.headers.get("Authorization");

  const res = await fetch(`${BACKEND_URL}/api/exercises`, {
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

  const res = await fetch(`${BACKEND_URL}/api/exercises`, {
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
