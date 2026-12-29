# Plan: Edit & Delete Exercises / ExerciseRecords

## Overview

Add ability to edit and delete exercises (tags only) and delete/edit exercise records from the UI via modals. Implement soft-delete on Exercise with a `deleted` column for future cleanup. Include tests throughout.

---

## Status (updated 2026-12-28)

- ✅ **Step 1 — Model Changes** (commit `1fd9e9d2`)
- ✅ **Step 2 — Database Migrations** (commit `1fd9e9d2`, migration `0005_add_exercise_deleted_and_updated_at.py`)
- ✅ **Step 3 — Backend API Changes** (commit `e1054765`) — verified 2026-12-28: 25/25 backend tests pass locally and in Docker; test DB config fixed in `f7fb1be`
- ✅ **Step 4 — Frontend Changes** (commit `c02fac23`) — all three TDD seams done: API layer (`lib/api-client` + 204 guard), 4 smart modal components + mutation hooks, dashboard/detail-page wiring. Design decisions locked with user (see §4 notes): components follow repo conventions, exercise actions trigger from dashboard cards, **no new API route handler files** (the `/api/*` catch-all rewrite in `next.config.ts` already proxies all methods/headers).
- ✅ **Step 5 — Testing** — backend 25/25; frontend 101/101 (13 files) as of 2026-12-28, built TDD red→green across the 3 confirmed seams
- ✅ **Step 6 — Files** — all done (see §6)
- 🔧 Unplanned repo hygiene, committed alongside: `97e33175` (gitignore `lib/` boilerplate was hiding `frontend/lib/` sources — `types.ts` had never been committed) and `7d7773a1` (two pre-existing type errors blocking `next build`: missing `afterEach` import, vitest 5 `coverage.thresholds` key rename)

---

## 1. Model Changes ✅

### Exercise — add `deleted` + `updated_at`

**File:** `backend/app/models/exercise.py`

- Add `deleted: Column(Boolean, nullable=False, server_default='false')` to the model
- Add `updated_at: Column(DateTime(timezone=True), nullable=True)` (nullable because only set on update)

### No other model changes needed

- ExerciseRecord already has the fields we need (sets as JSONB)
- Tags are stored as JSONB — replace the whole list on tag edit

---

## 2. Database Migrations ✅

**File:** `backend/alembic/versions/0005_add_exercise_deleted_and_updated_at.py`

Add two columns to the `exercises` table:
- `deleted` boolean, default false, NOT NULL
- `updated_at` datetime with timezone, nullable

---

## 3. Backend API Changes ✅

### 3a. PATCH `/api/exercises/{exercise_id}` — Edit exercise tags (and set updated_at) ✅

**File:** `backend/app/routers/exercises.py`

- Auth: bearer JWT (Depends on `get_current_user`)
- DB session via `get_db`
- Validate exercise exists and belongs to current user
- If `deleted=True`, return 404
- Accept body with optional `tags` field (list[str])
- On success: set `exercise.tags = body.tags` (replace whole list), `exercise.updated_at = now()`, commit
- Return full ExerciseRead response

**Pydantic schema:** Add `ExerciseUpdate` in `backend/app/schemas/exercise.py`:
```python
class ExerciseUpdate(BaseModel):
    tags: list[str] | None = None  # optional; send only changed fields
    
    class Config:
        extra = 'forbid'  # or just rely on default behavior
```

**Error handling:**
- 404 if exercise not found
- 403 if user doesn't own the exercise
- 404 (silently) if exercise is deleted

### 3b. DELETE `/api/exercises/{exercise_id}` — Soft-delete exercise + cascade records ✅

> As built: the dependent-record count filters by `exercise_id` only — ownership is verified first, so a `user_id` filter is redundant.

**File:** `backend/app/routers/exercises.py`

- Auth: bearer JWT
- DB session
- Find exercise, verify ownership
- **Count dependent records before soft-delete**: query `ExerciseRecord` for matching `exercise_id` and `user_id` → return count in response body
- Soft-delete the exercise: set `deleted = True`, `updated_at = now()`, commit
- Return 200 with `{ "id": "...", "deleted_count": N }`

**Error handling:**
- 404 if not found (including deleted)
- 403 if wrong owner

### 3c. PUT/PATCH `/api/exercises/{exercise_id}/records/{record_id}` — Edit exercise record ✅

> As built: PATCH only; `RecordUpdate` reuses the existing `SetInput` schema.

**File:** `backend/app/routers/records.py`

- Auth: bearer JWT
- Find record, verify both exercise and user ownership (belt + suspenders)
- Accept body with optional fields: `weight_unit_used`, `distance_unit_used`, `sets`
- Sets is a list of set objects — replace whole list
- Update cardio validation logic for records (same rules as create: cardio → distance required, non-cardio → distance must be null)

**Pydantic schema:** Add `RecordUpdate` in `backend/app/schemas/record.py`:
```python
class RecordUpdate(BaseModel):
    weight_unit_used: WeightUnit | None = None
    distance_unit_used: DistanceUnit | None = None  
    sets: list[SetCreate] | None = None  # reuse or create Set schema
    
    class Config:
        extra = 'forbid'
```

**Error handling:**
- 404 if record not found
- 403 if wrong owner
- 422 for cardio validation failures

### 3d. DELETE `/api/exercises/{exercise_id}/records/{record_id}` — Delete exercise record ✅

**File:** `backend/app/routers/records.py`

- Auth: bearer JWT
- Find record, verify ownership
- Delete record from DB, commit
- Return 204 (no content) or 200 with `{ "deleted": true }`

**Error handling:**
- 404 if not found
- 403 if wrong owner

### 3e. GET `/api/exercises` — Filter out deleted exercises by default ✅

**File:** `backend/app/routers/exercises.py` (existing endpoint)

- Add query parameter: `include_deleted: bool = Query(default=False)`
- When `include_deleted=False` (default), filter: `Exercise.deleted == False`
- When `include_deleted=True`, return all exercises including deleted ones

**File:** `backend/app/crud.py` (`get_exercises_for_user`)

- Add optional `include_deleted: bool = True` parameter — default to True for backward compat, then change default to False in the router call

---

## 4. Frontend Changes (finalized 2026-12-28)

> **Decisions locked with user:**
> 1. **File placement** — follow repo conventions: components in `frontend/components/`, tests in `frontend/tests/components/` + `tests/pages/`; the api-client test is colocated (`frontend/lib/api-client.test.ts`, mirroring `app/api/exercises/route.test.ts`). (Supersedes the `app/(protected)/exercises/` paths in the original plan — note there is no `/exercises` index page anyway; the exercise list *is* the dashboard.)
> 2. **Exercise actions trigger from dashboard ExerciseCards** — `ExerciseCard` is currently a pure `<Link>`, so it gets restructured: outer card div → inner link (existing content) + sibling hover-revealed action buttons. Buttons can't nest inside an anchor.
> 3. **Delete-exercise modal pre-fetches the record count** — backend only returns `deleted_count` *after* deleting; the modal calls `GET /api/exercises/{id}/records?limit=1` on mount and reads `total`.
> 4. **Smart modals** — they own their API calls via new React Query mutation hooks + `lib/api-client` (matching `AddRecordModal`). The dashboard currently has no providers, so it gets a `QueryClientProvider` wrapper (mirroring `ExerciseProviders`).
> 5. **Dashboard list refresh** — re-run the existing raw-fetch `loadExercises()` after a successful mutation (no React Query refactor of the list). The detail page refreshes via query invalidation, as it already does for creates.
> 6. **No new API route handler files** (supersedes original 4e) — `next.config.ts` already rewrites `/api/:path*` → backend, and the bundled Next.js 16 docs state array-form rewrites are applied *before* dynamic routes, so new `[id]` handler files would be shadowed (dead code). The rewrite proxies method + `Authorization` header transparently — already proven by records/auth/profile calls, which have no handler files. New endpoints are reached by adding functions to `lib/api-client.ts`.

### 4a. EditTagsModal component

**File:** `frontend/components/EditTagsModal.tsx` (new)

- Pre-populated tag chips (click × to remove) + input to add tags
- Submit → `useUpdateExercise` hook → `api-client.updateExercise` (PATCH `/api/exercises/{id}`)
- `onSuccess` callback prop (dashboard re-runs its loader); inline error state on API failure
- ESC / backdrop / Cancel close — existing modal conventions

### 4b. ConfirmDeleteExerciseModal component

**File:** `frontend/components/ConfirmDeleteExerciseModal.tsx` (new)

- Pre-fetches dependent-record `total` on mount (records endpoint, `limit=1`)
- Message: *"Deleting '{name}' will remove {N} workout logs."* (generic fallback while loading / if the count fetch fails)
- Confirm (destructive styling) → `useDeleteExercise` → DELETE; `onSuccess` → dashboard reload; Cancel closes
- Note: original test #31 ("navigates back to dashboard") is **adapted** — deletion happens *on* the dashboard, so success = card disappears + list reloads, no navigation.

### 4c. ConfirmDeleteRecordModal component

**File:** `frontend/components/ConfirmDeleteRecordModal.tsx` (new)

- *"This will permanently delete this workout log."*
- Confirm → `useDeleteRecord` → DELETE (backend returns **204 no content**); detail-page list refreshes via query invalidation; Cancel closes

### 4d. EditRecordModal component

**File:** `frontend/components/EditRecordModal.tsx` (new)

- Pre-populated form: weight unit selector, distance unit selector (shown only for cardio, via `isCardioExercise` from `lib/utils`), sets editor (reps × weight rows with add/remove — mirrors `AddRecordModal`'s SetRow pattern, minus the shared-weight toggle)
- No date field — backend `RecordUpdate` doesn't accept `recorded_at`
- Cardio-without-distance blocked client-side (mirrors the backend's 422 rule)
- Submit → `useUpdateRecord` → PATCH; success closes modal, invalidation refreshes the record list

### 4e. API access layer (supersedes "new route handler files")

**File:** `frontend/lib/api-client.ts` (modify)

- Add `updateExercise(id, tags)`, `deleteExercise(id)`, `updateRecord(exerciseId, recordId, data)`, `deleteRecord(exerciseId, recordId)`
- Extend `apiFetch` to tolerate **204 no-content** responses (`res.json()` throws on empty bodies — the backend record DELETE returns 204)
- All traffic flows through the existing `/api/*` catch-all rewrite in `next.config.ts`

### 4f. Hooks & wiring (required by 4a–4d; not in the original plan's file list)

- `frontend/hooks/useExercises.ts` — add `useUpdateExercise`, `useDeleteExercise` (invalidate `['exercises']`)
- `frontend/hooks/useRecords.ts` — add `useUpdateRecord`, `useDeleteRecord` (invalidate `['records', exerciseId]` + `['exercises']`, mirroring `useCreateRecord`)
- `frontend/components/ExerciseCard.tsx` (modify) — optional `onEditTags` / `onDelete` props → hover action buttons
- `frontend/components/RecordTable.tsx` (modify) — optional `onEditRecord` / `onDeleteRecord` props → per-row action buttons
- `frontend/app/(protected)/dashboard/page.tsx` (modify) — `QueryClientProvider` wrapper, re-runnable `loadExercises`, modal state + wiring
- `frontend/app/(protected)/exercises/[id]/page.tsx` (modify) — record modal state + wiring

---

## 5. Testing Plan

### Backend Tests ✅ — all 15 passing (verified 2026-12-28, local + Docker)

**File:** `backend/tests/test_exercise_update_delete.py` (new)

#### PATCH exercise — tag updates
| # | Test | Expected |
|---|------|----------|
| 1 | `PATCH /api/exercises/{id}` with valid tags → 200, returned entity has new tags | ✅ |
| 2 | `PATCH` with empty array → 200, tags cleared | ✅ |
| 3 | `PATCH` on deleted exercise → 404 | ✅ |
| 4 | `PATCH` by non-owner → 403 | ✅ |
| 5 | `PATCH` unauthenticated → 401 | ✅ |
| 6 | `PATCH` with body that includes `name` (not in ExerciseUpdate) → validation error, 422 | ✅ |

#### DELETE exercise — soft-delete + cascade
| # | Test | Expected |
|---|------|----------|
| 7 | `DELETE /api/exercises/{id}` where exercise has 0 records → 200, `{ "deleted_count": 0 }` | ✅ |
| 8 | `DELETE /api/exercises/{id}` where exercise has 3 records → 200, `{ "deleted_count": 3 }` | ✅ |
| 9 | Exercise is marked `deleted=True` after delete (query with `include_deleted=True`) | ✅ |
| 10 | Exercise no longer in default list (after filter applied) | ✅ |
| 11 | `DELETE` by non-owner → 403 | ✅ |
| 12 | `DELETE` unauthenticated → 401 | ✅ |
| 13 | `DELETE` on non-existent ID → 404 | ✅ |

#### GET exercises — deleted filtering
| # | Test | Expected |
|---|------|----------|
| 14 | Default list excludes deleted exercises | ✅ |
| 15 | `?include_deleted=true` includes deleted exercises | ✅ |

### ExerciseRecord Tests ✅ — all 10 passing (verified 2026-12-28, local + Docker)

**File:** `backend/tests/test_record_update_delete.py` (new)

#### PUT/PATCH exercise record
| # | Test | Expected |
|---|------|----------|
| 16 | `PATCH /api/exercises/{exercise_id}/records/{record_id}` with valid sets → 200, updated entity has new data | ✅ |
| 17 | Partial update (only weight_unit_used) → other fields unchanged | ✅ |
| 18 | Edit non-existent record → 404 | ✅ |
| 19 | Edit by non-owner → 403 | ✅ |
| 20 | Cardio exercise with `distance_unit_used=null` → 422 | ✅ |
| 21 | Non-cardio exercise with `distance_unit_used` set → 422 | ✅ |

#### DELETE exercise record
| # | Test | Expected |
|---|------|----------|
| 22 | `DELETE /api/exercises/{exercise_id}/records/{record_id}` → 204 or 200 with `{ "deleted": true }` | ✅ |
| 23 | Record no longer in list after delete | ✅ |
| 24 | Delete by non-owner → 403 | ✅ |
| 25 | Delete unauthenticated → 401 | ✅ |

### Frontend Tests (Vitest) — ✅ all passing (101/101, 13 files, verified 2026-12-28)

> **Seams confirmed with user (TDD):**
> - **Seam 1 — API layer:** `lib/api-client.ts` functions tested with stubbed global `fetch` (pin URL, method, auth header, body, 204 trap). Test file: `frontend/lib/api-client.test.ts` (new, colocated). ~5 tests — not in the original plan list, but pins the wire contract the modals depend on.
> - **Seam 2 — Modal components:** rendered with props, `@/lib/api-client` boundary stubbed. Catches pre-fill bugs, wrong payloads, close-on-success, inline errors.
> - **Seam 3 — Page wiring:** dashboard + detail page rendered with stubbed `fetch` (existing `dashboard.test.tsx` pattern). Catches missing buttons, modals not mounting, stale lists after edit/delete.
>
> Plan tests #26–39 map onto seams 2–3 (below); #28 splits (modal-close → seam 2, list-re-render → seam 3); #31 is adapted (see §4b); #35/#39 land in seam 3.

**File:** `frontend/tests/components/EditTagsModal.test.tsx` (new)

| # | Test | Expected |
|---|------|----------|
| 26 | Modal opens with pre-populated current tags | ✅ |
| 27 | Submitting edit sends correct PATCH request with new tags array | ✅ |
| 28 | On success, modal closes (seam 2) and exercises list re-renders (seam 3) | ✅ |
| 29 | On API error, inline error message displayed in modal | ✅ |

**File:** `frontend/tests/components/ConfirmDeleteExerciseModal.test.tsx` (new)

| # | Test | Expected |
|---|------|----------|
| 30 | Modal shows exercise name and dependent record count (pre-fetched via records endpoint) | ✅ |
| 31 | Confirming sends DELETE request → card disappears from dashboard list on success *(adapted: no navigation — delete happens on the dashboard)* | ✅ |
| 32 | Cancel closes modal without side effects | ✅ |
| 33 | Error state displayed if API fails | ✅ |

**File:** `frontend/tests/components/ConfirmDeleteRecordModal.test.tsx` (new)

| # | Test | Expected |
|---|------|----------|
| 34 | Modal shows confirmation message | ✅ |
| 35 | Confirming deletes record → refreshes list on exercise detail page *(seam 3)* | ✅ |
| 36 | Cancel has no effect | ✅ |

**File:** `frontend/tests/components/EditRecordModal.test.tsx` (new)

| # | Test | Expected |
|---|------|----------|
| 37 | Modal opens with pre-populated record data | ✅ |
| 38 | Submitting sends correct PATCH request | ✅ |
| 39 | On success, modal closes and list refreshes *(seam 2 close + seam 3 refresh)* | ✅ |

**Wiring tests (seam 3):** extend `frontend/tests/pages/dashboard.test.tsx` (card action buttons, edit modal opens, delete flow updates list) and extend `frontend/tests/components/ExerciseCard.test.tsx` (buttons render only when callbacks provided). New file `frontend/tests/pages/exercise-detail.test.tsx` (none exists today): record row buttons, edit/delete flows refresh the table.

---

## 6. Summary of Files to Create/Modify

### Backend ✅ (all done — commits `1fd9e9d2`, `e1054765`, `f7fb1be`)
| File | Action | Description |
|------|--------|-------------|
| `backend/app/models/exercise.py` | Modify | Add `deleted` + `updated_at` columns |
| `backend/app/routers/exercises.py` | Modify | Add PATCH, DELETE endpoints; filter list by deleted |
| `backend/app/routers/records.py` | Modify | Add PUT/PATCH + DELETE for individual records |
| `backend/app/schemas/exercise.py` | Modify | Add `ExerciseUpdate` schema |
| `backend/app/schemas/record.py` | Modify | Add `RecordUpdate` schema |
| `backend/app/crud.py` | Modify | Add `include_deleted` param to `get_exercises_for_user` (as built) |
| `backend/alembic/versions/0005_add_exercise_deleted_and_updated_at.py` | Create | Migration for new columns |
| `backend/tests/test_exercise_update_delete.py` | Create | Backend tests (15 tests) |
| `backend/tests/test_record_update_delete.py` | Create | Backend tests (10 tests) |

### Frontend ✅ (all done — commit `c02fac23`; see §4 for locked decisions)
| File | Action | Description |
|------|--------|-------------|
| `frontend/lib/api-client.ts` | Modify | Add updateExercise / deleteExercise / updateRecord / deleteRecord; 204-tolerant apiFetch |
| `frontend/lib/api-client.test.ts` | Create | Seam 1: wire-contract tests (~5, incl. 204 trap) |
| `frontend/hooks/useExercises.ts` | Modify | Add useUpdateExercise / useDeleteExercise mutations |
| `frontend/hooks/useRecords.ts` | Modify | Add useUpdateRecord / useDeleteRecord mutations |
| `frontend/components/EditTagsModal.tsx` | Create | Edit tags modal (smart) |
| `frontend/components/ConfirmDeleteExerciseModal.tsx` | Create | Delete confirmation with pre-fetched record count |
| `frontend/components/EditRecordModal.tsx` | Create | Edit record form modal (smart) |
| `frontend/components/ConfirmDeleteRecordModal.tsx` | Create | Record delete confirmation |
| `frontend/components/ExerciseCard.tsx` | Modify | Restructure: link area + hover action buttons (optional callbacks) |
| `frontend/components/RecordTable.tsx` | Modify | Per-row edit/delete action buttons (optional callbacks) |
| `frontend/app/(protected)/dashboard/page.tsx` | Modify | QueryClientProvider wrapper, re-runnable loader, modal wiring |
| `frontend/app/(protected)/exercises/[id]/page.tsx` | Modify | Record modal wiring |
| ~~`frontend/app/api/exercises/[id]/route.ts`~~ | ~~Create~~ | **Dropped** — catch-all rewrite shadows dynamic route handlers (dead code) |
| ~~`frontend/app/api/exercises/[exercise_id]/records/[record_id]/route.ts`~~ | ~~Create~~ | **Dropped** — same reason |
| `frontend/tests/components/EditTagsModal.test.tsx` | Create | Component test (seam 2) |
| `frontend/tests/components/ConfirmDeleteExerciseModal.test.tsx` | Create | Component test (seam 2) |
| `frontend/tests/components/ConfirmDeleteRecordModal.test.tsx` | Create | Component test (seam 2) |
| `frontend/tests/components/EditRecordModal.test.tsx` | Create | Component test (seam 2) |
| `frontend/tests/components/ExerciseCard.test.tsx` | Modify | Action-button tests |
| `frontend/tests/pages/dashboard.test.tsx` | Modify | Wiring tests (seam 3) |
| `frontend/tests/pages/exercise-detail.test.tsx` | Create | Detail-page wiring tests (seam 3) |

### Tests Total
- **Backend:** ✅ 25 tests (15 exercise + 10 record) — all passing
- **Frontend:** ✅ 101 tests across 13 files — plan #26–39 all covered (seams 2–3) + 5 seam-1 api-client wire-contract tests + wiring tests; `npm run lint` / `npm run test` / `npm run build` all verified 2026-12-28
