# Fitness Tracker — Complete Multistep Plan

## Data Models (Reference)

```
User
├── id: UUID (PK)
├── email: str (unique)
├── hashed_password: str
├── created_at: datetime
└── profile: UserProfile FK→1

UserProfile
├── user_id: UUID (FK → User, PK)
├── weight_unit: enum {LB, KG}  -- default LB
└── distance_unit: enum {MI, KM}  -- default MI

Exercise
├── id: UUID (PK)
├── user_id: UUID (FK → User)
├── name: str
└── tags: jsonb             -- simple array of strings

ExerciseRecord
├── id: UUID (PK)
├── exercise_id: UUID (FK → Exercise)
├── user_id: UUID (FK → User)
├── recorded_at: datetime     -- date + time of workout
├── weight_unit_used: enum {LB, KG}   -- snapshot at time of entry
├── distance_unit_used: enum {MI, KM} -- snapshot at time of entry
└── sets: jsonb               -- [{reps: int, weight: float}, ...]
```

## Auth Flow (JWT)

- Password hashing with `passlib` + `bcrypt`
- Access token lifetime: 30 min. Refresh token lifetime: 7 days
- Bearer token in Authorization header (cookies for refresh tokens deferred to later)
- FastAPI dependency: `get_current_user(token)` using Bearer header

## Environment Configuration

The frontend API base URL changes depending on whether apps run standalone or in Docker Compose together:

| Context | API URL the frontend needs |
|---------|---------------------------|
| Local dev (standalone Next.js + standalone backend) | `http://localhost:8000/api` |
| Both in Docker Compose together | `http://backend:8000/api` |

The frontend will use `NEXT_PUBLIC_API_URL` env variable, set to the appropriate value per context. The root `docker-compose.yml` will override this for the frontend container when running both services together.

---

## Milestone A: Infrastructure

### Step 1 — Scaffold Next.js app with Tailwind + custom colors ✅ COMPLETED

| Item | Details |
|------|---------|
| Create | `/frontend/` directory |
| Initialize | `npm create next-app@latest . --typescript --tailwind --eslint` |
| Update `globals.css` or `app/globals.css` | Define the color palette in Tailwind config (`tailwind.config.ts`) and CSS custom properties: `--primary: #F1F6F9`, `--secondary: #394867`, `--third: #212A3E`, `--fourth: #9BA4B5` |
| Tailwind config `content` | `"./app/**/*.{ts,tsx}"` |
| Create base layout | `/frontend/app/layout.tsx` with system font, dark background (`--third`) and light text, wrapping a `<main>` container |

**Files created:**
- `frontend/package.json`, `frontend/tsconfig.json`, etc. (scaffolded by Next.js)
- `frontend/app/globals.css` — custom color theme via Tailwind v4 `@theme inline` block
- `frontend/app/layout.tsx` — dark base layout (`bg-third text-primary`), Geist font, `<main>` wrapper
- `frontend/app/page.tsx` — "Fitness Tracker" landing page with title, description, and "Get Started" CTA link to `/login`

### Step 2 — Docker Compose for frontend dev server ✅ COMPLETED

| Item | Details |
|------|---------|
| Create | `/frontend/Dockerfile` (multi-stage: Node alpine builder → Next.js serve) |
| Create | `/frontend/docker-compose.yml` (bind-mount source, run `next dev --port 3000`) |
| Update root | Add `make frontend-start` / `make frontend-stop` in `Makefile` calling `docker compose -f frontend/docker-compose.yml up/down -d` |
| Add env file | `/frontend/.env.local` with `NEXT_PUBLIC_API_URL=http://localhost:8000/api` |

**Files created:**
- `frontend/Dockerfile` — Node 22 Alpine image, npm install + dev server
- `frontend/docker-compose.yml` — bind-mount source, expose port 3000
- `frontend/.env.local` — `NEXT_PUBLIC_API_URL=http://localhost:8000/api`
- `Makefile` (at repo root) with `frontend-start`, `frontend-stop` targets

**Verification:** Build completed successfully (`npm run build` passed, TypeScript checked, static pages generated). Docker Compose config validated.

### Step 3 — Scaffold FastAPI backend + CORS configuration ✅ COMPLETED

| Item | Details |
|------|---------|
| Create | `/backend/` directory |
| Initialize | Python venv, install `fastapi`, `uvicorn`, `sqlalchemy`, `alembic`, `pydantic`, `passlib[bcrypt]`, `python-jose[cryptography]`, `python-multipart`, `pydantic-settings` |
| Create structure: | All files created (see below). System Python 3.14 packages used directly. |
| `- backend/app/__init__.py` | |
| `- backend/app/main.py` — app factory, lifespan, CORS middleware, mount routers | |
| `- backend/app/config.py` — env vars (DB URL, JWT secret, CORS origins) via `pydantic-settings` | |
| `- backend/app/deps.py` — shared dependencies: password hashing helpers (`verify_password`, `hash_password`) | |
| `- backend/app/models/` — SQLAlchemy ORM models | |
| `- backend/app/schemas/` — Pydantic request/response schemas | |
| `- backend/app/routers/` — route handlers | |
| `- backend/app/crud.py` — CRUD helpers (generic repo functions) | |
| `- backend/app/security.py` — JWT utilities: create/access token, password hashing, token verification | |
| `- backend/alembic.ini`, `backend/alembic/` — Alembic init | |

**`backend/app/config.py`:** ✅ created (identical to spec)
```python
from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    DATABASE_URL: str = "postgresql+asyncpg://postgres:postgres@postgres:5432/fitness_tracker"
    JWT_SECRET_KEY: str = "change-me-in-production"
    JWT_ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 30
    REFRESH_TOKEN_EXPIRE_DAYS: int = 7
    
    # CORS — configured early so every API test works in dev
    FRONTEND_URL: str = "http://localhost:3000"

settings = Settings()
```

**`backend/app/main.py`:** ✅ created (app factory with CORS middleware)
```python
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from .config import settings

app = FastAPI(title="Fitness Tracker API", docs_url="/docs", redoc_url="/redoc")
# ... CORS middleware configured per spec
```

**Files created:**
- `backend/app/main.py` — app factory + CORS middleware ✅
- `backend/app/config.py` — pydantic-settings ✅
- `backend/app/deps.py` — password hashing helpers (verify_password, hash_password) ✅
- `backend/app/crud.py` — generic CRUD helpers (create_record, get_all, get_by_id) ✅
- `backend/app/security.py` — JWT create_access_token, decode_access_token, verify_password ✅
- `backend/app/models/__init__.py` — SQLAlchemy Base + naming convention for constraints ✅
- `backend/app/schemas/__init__.py` — empty package init ✅
- `backend/alembic.ini`, `backend/alembic/env.py` — Alembic config targeting app.models.Base ✅

### Step 4 — Docker Compose for backend dev server ✅ COMPLETED

| Item | Details |
|------|---------|
| Create | `/backend/Dockerfile` (Python slim, install deps, copy code) |
| Create | `/backend/docker-compose.yml` (uvicorn `--reload --port 8000`, expose 8000) |
| Add to root | `make backend-start` / `make backend-stop` in `Makefile` |

**Files created:**
- `backend/Dockerfile` — Python 3.12-slim, installs gcc/libc-dev/libpq-dev for native pg deps, copies requirements then app code, runs uvicorn --reload ✅
- `backend/docker-compose.yml` — bind-mount source, expose port 8000, depends_on postgres service_healthy ✅
- Updated root `Makefile` with `backend-start`, `backend-stop` targets ✅

### Step 5 — Postgres container + Alembic migrations ✅ COMPLETED

| Item | Details |
|------|---------|
| Add to root | In a single **docker-compose.yml at repo root**, include all three services: `frontend`, `backend`, `postgres` |
| Postgres service: | image `postgres:16`, env vars for DB name/user/password, expose 5432 (internal), named volume for data persistence |
| Backend depends_on | `postgres` with condition `service_healthy` |
| Create | `/backend/scripts/migrate.sh` — script that runs alembic upgrade head and init as needed |
| Add to Makefile | `make migrate-up`, `make migrate-down`, `make migrate-init` calling the scripts via `docker compose exec backend ...` |

**Files created:**
- Root `docker-compose.yml` — three services: `postgres` (pg 16, healthcheck, named volume), `backend` (depends on postgres), `frontend` (depends on backend)
- `backend/scripts/migrate.sh` (executable) — `upgrade-head`, `downgrade-one`, and `init` actions
- Updated root `Makefile` with `migrate-up`, `migrate-down`, `migrate-init` targets

---

## Milestone B: Users & Auth

### Step 6 — User table + unit preferences in DB ✅ COMPLETED

| Item | Details |
|------|---------|
| Add models | `/backend/app/models/user.py`: `User` (id, email, hashed_password, created_at) and `UserProfile` (user_id FK, weight_unit enum, distance_unit enum) |
| Enum types | Define enums in shared module: `WeightUnit("LB", "KG")`, `DistanceUnit("MI", "KM")` |
| Default values | UserProfile defaults: `weight_unit = "LB"`, `distance_unit = "MI"` |
| Create migration | Run `make migrate-init` then commit the generated migration |

**Files created:**
- `backend/app/models/user.py` ✅
- `backend/app/schemas/user.py` ✅: request/response schemas for User and UserProfile
- `backend/alembic/versions/0001_create_users_and_profiles.py` ✅: initial migration for users + user_profiles tables

### Step 7 — Auth endpoints: register + login ✅ COMPLETED

| Item | Details |
|------|---------|
| Route file | `/backend/app/routers/auth.py` |
| Endpoint `POST /api/auth/register` | body: `{email, password}` → hash, create User + UserProfile (with defaults), return JWT |
| Endpoint `POST /api/auth/login` | body: `{email, password}` → verify, return JWT |
| Endpoint `GET /api/auth/me` | requires auth → returns current user profile data (no sensitive fields) |
| Token format | Bearer in Authorization header; refresh token deferred to later |

**Files created:**
- `backend/app/routers/auth.py` ✅

### Step 8 — Frontend login page ✅ COMPLETED

| Item | Details |
|------|---------|
| Create | `/frontend/app/login/page.tsx` |
| Form fields | Email + password inputs with validation |
| On submit | POST to `/api/auth/login` → store JWT in memory and route redirect to home page |
| Style | Navy background (`--secondary`), centered form card, light input fields using `--primary` border |

**Files created:**
- `frontend/app/login/page.tsx`
- `frontend/lib/auth.ts` — fetch wrapper with JWT header, token management, auth state hook
- `frontend/app/register/page.tsx` — account creation page with email + password confirmation

### Step 9 — Profile creation for new users ✅ COMPLETED

| Item | Details |
|------|---------|
| Logic check | After login, the frontend calls `GET /api/user/profile` to see if a profile exists. If not, routes to `/profile/create`. On register, a default profile (LB/Mi) is created automatically. |
| Create page | `/frontend/app/profile/create/page.tsx` |
| Form fields | Weight unit selector (LB / KG radio), Distance unit selector (MI / KM radio) |
| On submit | POST to `/api/user/profile` → save, then redirect to `/placeholder` |
| Backend endpoint | `POST /api/user/profile` — create/update UserProfile with current user's preferences. **Requires auth.** |

**Files created:**
- `frontend/app/profile/create/page.tsx` ✅
- `backend/app/routers/user.py` ✅: `GET /api/user/profile` + `POST /api/user/profile` endpoints
- `backend/app/schemas/user.py` ✅: added `RegisterResponse` schema with `profile_created` flag

### Step 10 — Shared layout + WIP page post-login ✅ COMPLETED

| Item | Details |
|------|---------|
| Protect routes | Next.js route group `(protected)` with a shared layout that checks for valid JWT in sessionStorage → redirects to `/login` if invalid |
| Create WIP page | `frontend/app/(protected)/placeholder/page.tsx` — show "Dashboard coming soon" with the app's color palette |
| Redirect target | After login or profile creation, redirect to `/placeholder`. Login page calls `GET /api/user/profile` after authenticating; if no profile exists → routes to `/profile/create` instead. |

**Files created:**
- `frontend/app/(protected)/placeholder/page.tsx` ✅
- `frontend/app/(protected)/layout.tsx` ✅: client-side auth guard (checks sessionStorage for token, redirects to /login)
- `frontend/lib/auth.ts` ✅: added `register()` function to useAuth hook + `fetchProfile()` helper for checking profile existence

### Step 10a — Account creation page (added) ✅ COMPLETED

| Item | Details |
|------|---------|
| Create page | `/frontend/app/register/page.tsx` — form with email, password, confirm-password fields. Validates that passwords match and are ≥6 chars. Calls `POST /api/auth/register`, then redirects to `/placeholder`. |
| Landing page updated | `/frontend/app/page.tsx` — now has both "Sign in" and "Create an account" CTA buttons side by side. |

---

## Milestone C: Exercises CRUD

### Step 11 — Exercise model + DB migration ✅ COMPLETED

| Item | Details |
|------|---------|
| Model file | `/backend/app/models/exercise.py`: `Exercise(id, user_id FK, name str, tags jsonb)` |
| Schemas | `/backend/app/schemas/exercise.py`: `ExerciseCreate`, `ExerciseRead` (with id, name, tags, created_at) |
| Create migration | Run `make migrate-up` to apply |

**Files created:**
- `backend/app/models/exercise.py` ✅
- `backend/app/schemas/exercise.py` ✅
- `backend/alembic/versions/0002_create_exercises_table.py` ✅: migration for exercises table

### Step 12 — Backend exercise endpoints

| Item | Details |
|------|---------|
| Route file | `/backend/app/routers/exercises.py` |
| Endpoint `POST /api/exercises` | body: `{name, tags?: string[]}` → create record, return ExerciseRead. **Requires auth.** |
| Endpoint `GET /api/exercises` | returns all exercises for current user, ordered by created_at desc. **Requires auth.** |
| CRUD helpers | Add exercise functions in `/backend/app/crud.py` |

**Files created:**
- `backend/app/routers/exercises.py`

### Step 13 — Frontend exercise list page (with cards + chart) ✅ COMPLETED

| Item | Details |
|------|---------|
| Replace WIP route | `/frontend/app/dashboard/page.tsx` replaces the placeholder |
| Fetch data | On mount, GET `/api/exercises` using auth hook → display loading/error states |
| Layout | Rows of exercise cards in a responsive grid (2-3 columns on desktop, 1 on mobile) |
| Card design: | - **Title**: exercise name, large and bold<br>- **Mini progress chart**: small area/line chart using Recharts showing last N records' weight trend<br>- Style: dark card (`--third`), light text, accent line color from `--fourth` or a green tone for positive trends |
| "Add Exercise" button | Floating/fixed action button in top-right corner (triggers Step 14 modal) |

**Files created:**
- `frontend/app/dashboard/page.tsx`
- `frontend/components/ExerciseCard.tsx`
- `frontend/components/MiniChart.tsx` — thin Recharts wrapper that takes an array of `{date, weight}` and renders a small area chart (~80px tall)
- `frontend/app/globals.css` — add card styles if Tailwind utilities aren't enough

### Step 14 — "New Exercise" modal ✅ COMPLETED

| Item | Details |
|------|---------|
| Component | `/frontend/components/NewExerciseModal.tsx` |
| Fields | Name input (required), Tags input (comma-separated or tag chips) |
| On submit | POST to `/api/exercises` with body, then revalidate/fetch exercises list again |
| UX | Modal backdrop overlay, centered card form, close on backdrop click or ESC key |

**Files created:**
- `frontend/components/NewExerciseModal.tsx`

---

## Milestone D: Records Backend

### Step 15 — ExerciseRecord model + migration ✅ COMPLETED

| Item | Details |
|------|---------|
| Model file | `/backend/app/models/record.py`: <br>```python<br>class ExerciseRecord(Base):<br>    id = Column(UUID, primary_key=True)<br>    exercise_id = Column(UUID, ForeignKey("exercises.id"))<br>    user_id = Column(UUID, ForeignKey("users.id"))<br>    recorded_at = Column(DateTime, server_default=func.now())<br>    weight_unit_used = Column(Enum(WeightUnit), nullable=False)<br>    distance_unit_used = Column(Enum(DistanceUnit), nullable=True)<br>    sets = Column(JSON, nullable=False)  -- [{"reps": int, "weight": float}, ...]<br>``` |
| Schemas | `/backend/app/schemas/record.py`: `RecordCreate` (exercise_id, recorded_at, weight_unit_used, distance_unit_used, sets), `RecordRead` (all fields with exercise name) |
| Migration | Run `make migrate-up` |

**Files created:**
- `backend/app/models/record.py` ✅
- `backend/app/schemas/record.py` ✅
- `backend/alembic/versions/0003_create_exercise_records_table.py` ✅: migration for ExerciseRecord table with enum types

### Step 16 — Backend record endpoints ✅ COMPLETED

| Item | Details |
|------|---------|
| Route file | `/backend/app/routers/records.py` |
| Endpoint `POST /api/exercises/{exercise_id}/records` | body: `{recorded_at, weight_unit_used, distance_unit_used?, sets: [{reps, weight}]}` → create. **Requires auth.** Validates exercise ownership, cardio-tag distance requirements. Returns created RecordRead. |
| Endpoint `GET /api/exercises/{exercise_id}/records` | query params: `limit=10, offset=0`. Returns paginated list of records for that exercise belonging to current user. **Requires auth.** Verifies ownership and scopes by user_id. Returns `{items: [RecordRead], total: int}` with pagination links. |
| CRUD helpers | Added `get_records_for_exercise_and_user()` and `count_records_for_exercise_and_user()` in `/backend/app/crud.py` |

**Files created:**
- `backend/app/routers/records.py` ✅

---

## Milestone E: Exercise Detail Frontend — ✅ COMPLETE

**Committed:** `9e907cf`, `317d105`, `c68045c`, `1e9f742`

### Step 17 — Exercise detail page shell + sidebar nav ✅ COMPLETED

| Item | Details |
|------|---------|
| Route | `/frontend/app/exercises/[id]/page.tsx` |
| Layout: | **Left sidebar** (240px on desktop, collapsible via hamburger) — list of all user's exercises as clickable cards. Collapses to 0 width when toggled off. On mobile (<768px): hidden by default, slides in as overlay with semi-transparent backdrop.<br><br>**Main content area** — header with exercise name, then chart + table sections below |
| Data fetch | GET `/api/exercises` on mount via React Query `useQuery(['exercises'])` → builds sidebar list |

**Files created:**
- `frontend/app/exercises/[id]/page.tsx` — detail page layout shell
- `frontend/app/exercises/[id]/loading.tsx` — Suspense fallback
- `frontend/app/exercises/[id]/providers.tsx` — QueryClientProvider + ToastProvider
- `frontend/components/Sidebar.tsx` — collapsible sidebar with exercise list
- `frontend/components/ExerciseListItem.tsx` — compact card for sidebar

### Step 18 — Progress chart on exercise page ✅ COMPLETED

| Item | Details |
|------|---------|
| Chart library | **Recharts** (already installed from Step 13) |
| Component | `/frontend/components/ProgressChart.tsx` |
| Features: | - Single Y-axis chart with **toggle buttons** for weight/reps display (not dual axis)<br>- Eye-icon toggle per series to show/hide independently<br>- X-axis: date formatted "Jan 15", responsive via `<ResponsiveContainer>`<br>- Chart colors: weight line in `--fourth` (#9BA4B5), reps line in green accent (#6EE7B7)<br>- Fill gradient below the active series |
| Data source | Fetch `GET /api/exercises/{id}/records?limit=100&offset=0` → transform to `{date, weight, reps}` array for chart (sorted ascending) |

**Files created:**
- `frontend/components/ProgressChart.tsx`

### Step 19 — Paginated table with last 10 records ✅ COMPLETED

| Item | Details |
|------|---------|
| Component | `/frontend/components/RecordTable.tsx` |
| Layout: | - Column headers: Date | Weight Unit | Sets breakdown<br>- Default view: **10 records per page** (matches backend default)<br>- Pagination controls at bottom: previous / next + "Page X of Y" indicator, total count |
| Set display | Compact format: `"3 sets × 8 reps @ 135 lbs"` or `"Set 1: 8×135, Set 2: 8×130, Set 3: 8×125"` if weights differ per set |

**Files created:**
- `frontend/components/RecordTable.tsx`

### Step 20 — "Add Record" modal form ✅ COMPLETED

| Item | Details |
|------|---------|
| Component | `/frontend/components/AddRecordModal.tsx` |
| Fields: | - **Date picker** (defaults to today, required)<br>- **Weight unit** dropdown (LB / KG, from user profile) — required<br>- **Distance unit** dropdown (MI / KM, shown conditionally only for cardio exercises) — conditional<br>- **Sets section**: starts with 1 set row → add/remove buttons. Each row has reps + weight inputs<br>- **"All sets same weight" checkbox**: shared weight field propagates to every set row when checked |
| On submit | React Query `useMutation` → POST `/api/exercises/{id}/records` → on success: close modal, invalidate chart + table queries via `queryClient.invalidateQueries()` |

**Files created:**
- `frontend/components/AddRecordModal.tsx`

### Step 21 — Wire up submit → refresh cycle ✅ COMPLETED

| Item | Details |
|------|---------|
| Data fetching | **React Query** (`@tanstack/react-query`, installed via `npm i @tanstack/react-query`) — automatic refetching, caching, invalidation |
| On record submit success | `queryClient.invalidateQueries({ queryKey: ['records', exerciseId] })` → auto-refetches chart + table data. Also invalidates `['exercises']` to update sidebar counts. |
| Error handling | Custom lightweight **Toast component** — stackable, auto-dismisses after 3s, slide-in/out CSS animation, no external dependency |

**Files created:**
- `frontend/hooks/useExercises.ts` — `useExercises()`, `useCreateExercise()` React Query hooks
- `frontend/hooks/useRecords.ts` — `useExerciseRecords()`, `useExerciseRecordsUnlimited()`, `transformToChartDatum()`, `useCreateRecord()` + mutation
- `frontend/hooks/useProfile.ts` — `useUserProfile()` hook for weight/distance preferences
- `frontend/lib/api-client.ts` — central authenticated fetch wrapper: `getExercises()`, `createExercise()`, `getRecords()`, `createRecord()`
- `frontend/lib/types.ts` — shared TypeScript types (Exercise, RecordRead, PaginatedRecords, ChartDatum, SetInput)
- `frontend/components/Toast.tsx` — lightweight toast notifications via React Context

**Files modified:**
- `frontend/app/globals.css` — added `@keyframes toast-in` animation
- `frontend/lib/auth.ts` — extended `UserPayload` with `weight_unit`/`distance_unit`; updated login to also fetch and cache profile preferences

**Post-implementation bug fixes applied:**
| # | Issue | Fix | Commit |
|---|-------|-----|--------|
| 1 | Chart dates reversed (newest→oldest L→R) | Added `.sort()` ascending in `transformToChartDatum` | `c68045c` |
| 2 | RecordTable "Invalid Date" in date column | Removed `+ "T00:00:00"` from `new Date()` call — backend already returns full ISO timestamp | `c68045c` |
| 3 | Weight inputs reject non-increment values (e.g. 43 lbs) | Changed `step={2.5}`/`step={1}` to `step="any"` on both weight fields | `1e9f742` |

---

## Milestone F: Polish — NOT YET STARTED

---

## Milestone F: Polish

### Step 22 — Responsive sidebar collapse

| Item | Details |
|------|---------|
| Add hamburger toggle button | Top-left of exercise detail page. On click, sidebar animates from 240px → 0 (or icon-only mode). Use CSS transition `width 0.3s ease`. |
| Mobile behavior | On screens < 768px: sidebar starts collapsed by default, overlay mode instead of inline. When open, semi-transparent backdrop behind it. |

**Modified files:**
- `frontend/components/Sidebar.tsx` — add toggle logic, responsive breakpoints via Tailwind classes

### Step 23 — Unit conversion at render time

| Item | Details |
|------|---------|
| Concept: | Records store the units they were entered with (snapshot). The chart and table should optionally display in a **user's current preference** by converting on the fly. |
| Implementation | In frontend, detect user's current weight/distance unit from their profile data. Before passing to chart/table, apply conversion:<br>- `kg → lb`: multiply weight by 2.20462<br>- `km → mi`: multiply distance by 0.621371<br>- Show a small "Displaying in {unit}" label near the chart/table |
| Future: | Move this to a backend endpoint if user changes units and wants historical data re-displayed, but for now frontend-side conversion is fine since records carry their unit snapshot. |

**Modified files:**
- `frontend/lib/utils.ts` — helper functions `convertWeight(value, fromUnit, toUnit)`, `convertDistance(value, fromUnit, toUnit)`
- Update chart/table components to use the conversion helpers

### Step 24 — Final polish & wiring (updated)

| Item | Details |
|------|---------|
| **Docker compose integration** | Ensure root `docker-compose.yml` includes `frontend`, `backend`, and `postgres` all together with proper networking so frontend can proxy API calls to the backend service. Consider using a reverse proxy (nginx/Caddy) in production, or simple environment variable forwarding in dev (`REACT_APP_API_URL=http://localhost:8000/api`). |
| **Environment examples** | Create `.env.example` files at root and in `backend/` with all required env vars (DB URL, JWT secret, CORS origins). |
| **Linting & formatting** | Prettier + ESLint for frontend, Ruff or Black for backend. |

---

## Suggested Dependency Graph (what to build in order)

```
Step 1 → Step 2 → Step 3 → Step 4 → Step 5      (Infrastructure: all stack components bootable)
    ↓
Step 6 → Step 7                                    (DB models + Auth endpoints ready)
    ↓
Step 8 → Step 9 → Step 10                          (Login, profile creation, WIP page functional)
    ↓
Step 11 → Step 12                                  (Exercise DB model + API endpoints)
    ↓
Step 13 → Step 14                                  (Exercise list UI + "Add Exercise" modal — replace WIP page)
    ↓
Step 15 → Step 16                                  (Record model + backend endpoints)
    ↓
Step 17 → Step 18 → Step 19 → Step 20 → Step 21   (Exercise detail page: sidebar, chart, table, record form)
    ↓
Step 22 → Step 23 → Step 24                        (Responsive polish, unit conversion, final integration)
```

## Key Decisions Recap

| Decision | Choice |
|----------|--------|
| Auth | JWT via Bearer header (refresh tokens deferred to later) |
| ORM | SQLAlchemy (declarative Base + Alembic for migrations) |
| Tags storage | `jsonb` column on Exercise model |
| Units | Enums: `WeightUnit(LB/KG)`, `DistanceUnit(MI/KM)` — stored as snapshots on records |
| Charting | Recharts |
| Unit conversion | Frontend-side at render time (records carry their original unit as snapshot) |
| CORS | Configured in Step 3 (backend scaffold), not deferred to polish phase |
| API URL | Configurable via `NEXT_PUBLIC_API_URL` env var (`localhost:8000` standalone, `http://backend:8000` in Docker Compose) |
