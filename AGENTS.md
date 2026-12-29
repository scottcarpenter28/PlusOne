# PlusOne — Agent Quick Reference

## Stack

| Layer | Tech |
|-------|------|
| Frontend | Next.js 16 (App Router) · Tailwind v4 · Recharts · Vitest · ESLint |
| Backend | FastAPI · SQLAlchemy (sync) + Alembic · Pydantic v2 |
| Infra | Docker Compose · PostgreSQL 16 |

## Run & stop everything

```bash
make start-all      # boot postgres → backend → frontend
make stop-all       # bring everything down
make rebuild-all    # rebuild images and restart (one-stop dev loop)
```

Per-service: `make {frontend,backend}-{start,stop}`

## Database migrations

```bash
make migrate-up          # apply pending migrations (upgrade-head)
make migrate-down        # rollback one migration (downgrade-one)
make migrate-init        # re-run `alembic init` if schema changes break autogenerate
```

Migrations live in `backend/alembic/versions/`. All model classes must be imported in `app/models/__init__.py` for Alembic autogenerate to find them.

## Frontend commands (inside `frontend/`)

```bash
npm run dev       # Next.js dev server (also covered by `make frontend-start`)
npm run build     # production build
npm run lint      # ESLint
npm run test      # Vitest (jsdom, globals enabled) — setup at tests/vitest.setup.ts
```

`@/` path alias maps to `frontend/` root.

## Auth flow

- Bearer JWT token stored in **sessionStorage** (`fitness-tracker-token`); refresh token under `fitness-tracker-refresh`, cached user under `fitness-tracker-user`. Use `getAccessToken()` from `lib/auth.ts` — never read the raw key.
- Access token lifetime: 30 min; refresh token: 7 days (auto-refreshed on 401 by `fetchAuthenticated` in `lib/auth.ts`).
- Frontend pages under `(protected)/` gate on sessionStorage presence.
- Backend `deps.py` provides auth dependency. Routers check it explicitly.
- **Frontend proxies all API calls via `/api/*` route handlers** — e.g. `frontend/app/api/exercises/route.ts`. Do not make browser `fetch()` calls to the backend directly; use Next.js API routes instead.

## Env variables (the tricky bits)

| Variable | Where | Purpose |
|----------|-------|---------|
| `FRONTEND_URL` | backend/.env.local → docker-compose.yml | CORS allowed origins (comma-separated for multiple values) |
| `NEXT_PUBLIC_API_URL` | frontend/.env.local (standalone: `http://localhost:8000/api`) | Proxy target for API routes — overridden in Docker Compose root file to `http://backend:8000/api` |
| `BACKEND_URL` | API route handler (fallback) | Strip `/api` suffix from `NEXT_PUBLIC_API_URL`; defaults to `http://localhost:8000` |
| `JWT_SECRET_KEY` | backend config.py | Change before production. Defaults to `"change-me-in-production"` |

## Architecture notes

- **Frontend entry**: `frontend/app/page.tsx` → routes via App Router (`app/` directory).
- **Backend entry**: `backend/app/main.py` — creates app, mounts routers in: `auth`, `user`, `exercises`.
- **Models**: `backend/app/models/` — `User`, `UserProfile`, `Exercise`. More planned (record model per plan.md).
- **CRUD pattern**: Generic `crud.py` helpers (`create_record`, `get_all`, `get_by_id`) parameterized over session + model. Route-specific helpers layer on top (`create_exercise`, `get_exercises_for_user`).
- **Colors** (Tailwind v4 @theme in `globals.css`): primary `#F1F6F9`, secondary `#394867`, third `#212A3E`, fourth `#9BA4B5`.
- **Plan & spec**: see `plan.md` (full build plan), `app.md` (feature specs).

## Existing instruction sources to check before coding with Next.js

Frontend `AGENTS.md` (`frontend/AGENTS.md`) is auto-managed by Next.js and includes agent rules for this specific version. Consult it when the agent warns about API differences from training data.

## Testing notes

- Frontend tests use **Vitest + jsdom** (not happy-dom). Component tests import `@testing-library/react` globally.
- Backend tests require a running PostgreSQL instance (use `make start-all` or set up a local one). No test DB fixture exists yet — add one before integration tests.
- No end-to-end tests exist.
