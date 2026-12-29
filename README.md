# PlusOne Fitness Tracker

A modern fitness-tracking application built with Next.js and FastAPI, featuring exercise management, user profiles, and JWT-based authentication.

>Info:
>Created with Opencode, Ollama, and Qwen3.6

## Stack

| Layer | Tech |
|-------|------|
| Frontend | Next.js 16 (App Router) · Tailwind v4 · Recharts · Vitest · ESLint |
| Backend | FastAPI · SQLAlchemy (sync) + Alembic · Pydantic v2 |
| Infra | Docker Compose · PostgreSQL 16 |

## Getting Started

### Prerequisites

- Docker & Docker Compose
- Node.js 18+ (for local frontend dev)

### Run Everything

```bash
make start-all      # boot postgres → backend → frontend
make stop-all       # bring everything down
make rebuild-all    # rebuild images and restart
```

Per-service: `make {frontend,backend}-{start,stop}`

### Database Migrations

```bash
make migrate-up          # apply pending migrations (upgrade-head)
make migrate-down        # rollback one migration (downgrade-one)
make migrate-init        # re-run alembic init if schema changes break autogenerate
```

## Production Deployment

Images are published to the GitHub Container Registry (GHCR) **only when a
version tag is pushed** — no per-merge builds. Packages are public (MIT), so
servers can pull them without logging in.

### Publish a release

```bash
git tag v1.0.0
git push origin v1.0.0   # CI builds + pushes ghcr.io/scottcarpenter28/plusone-{backend,frontend}
```

Tags produced per release: `1.0.0`, `1.0`, `latest`, `sha-<short-sha>`.

### Deploy to a server

The repo and the published images are public, so **no GitHub or Docker login
is needed on the server** — clone and pull over HTTPS:

```bash
git clone https://github.com/scottcarpenter28/PlusOne.git
cd PlusOne
cp .env.example .env     # fill in POSTGRES_PASSWORD, JWT_SECRET_KEY, FRONTEND_URL
./run.sh --pull          # pulls images, runs DB migrations, starts the stack
```

`run.sh` is idempotent — re-run it for updates after `git pull`. Ports are
configurable in `.env`: **`FRONTEND_PORT`** (default 3000) is the app's
public port; `BACKEND_PORT` / `POSTGRES_PORT` are published on the server's
loopback interface only (direct API debugging / psql from the host, not
network-reachable). Migrations (`alembic upgrade head`) are applied before
the app starts. `make deploy` is an alias for `./run.sh --pull`.

> ⚠️ `FRONTEND_URL` (used for CORS) must include the same port as
> `FRONTEND_PORT`, e.g. `FRONTEND_URL=http://203.0.113.10:8080`.

## Architecture

- **Frontend entry**: `frontend/app/page.tsx` → routes via App Router (`app/` directory).
- **Backend entry**: `backend/app/main.py` — creates app, mounts routers in auth, user, exercises.
- **Models**: `backend/app/models/` — User, UserProfile, Exercise.
- **CRUD pattern**: Generic `crud.py` helpers parameterized over session + model, with route-specific helpers layered on top.
- **Auth**: Bearer JWT token stored in sessionStorage (`plusone-token`). Access token 30 min; refresh token 7 days.
- **API proxy**: Frontend routes all API calls via `/api/*` Next.js route handlers — do not make browser `fetch()` calls to the backend directly.

## Env Variables

| Variable | Where | Purpose |
|----------|-------|---------|
| `FRONTEND_URL` | backend/.env.local → docker-compose.yml | CORS allowed origins (comma-separated) |
| `NEXT_PUBLIC_API_URL` | frontend/.env.local | Proxy target for API routes |
| `BACKEND_URL` | API route handler (fallback) | Strip `/api` suffix from `NEXT_PUBLIC_API_URL` |
| `JWT_SECRET_KEY` | backend config.py | **Change before production.** Defaults to `"change-me-in-production"` |

## License

MIT — see [LICENSE](LICENSE) for details.
