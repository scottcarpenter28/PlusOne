/**
 * Seam 3 — Exercise detail page wiring tests.
 * Record row action buttons, edit/delete modals, table refresh after mutations.
 * Network is stubbed at global fetch — the real boundary for this page's
 * React Query hooks — with a stateful store so refreshes reflect changes.
 */

import { describe, it, expect, vi, afterEach } from 'vitest'
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react'
import { Suspense, act } from 'react'
import ExerciseDetailPage from '../../app/(protected)/exercises/[id]/page'
import type { RecordRead } from '@/lib/types'

vi.mock('../../lib/auth', () => ({
  getAccessToken: vi.fn(() => 'test-jwt-token'),
  useAuth: vi.fn(() => ({ user: null, loading: false, login: vi.fn(), register: vi.fn(), logout: vi.fn() })),
  fetchProfile: vi.fn(() => Promise.resolve({ weight_unit: 'LB', distance_unit: 'MI' })),
}))

vi.mock('@/hooks/useProfile', () => ({
  useUserProfile: vi.fn(() => ({ weight_unit: 'LB', distance_unit: 'MI' })),
}))

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn() }),
}))

const exercise = {
  id: 'abc',
  user_id: 'u1',
  name: 'Bench Press',
  tags: ['chest', 'compound'],
  created_at: '2025-01-01T00:00:00Z',
  recent_records: [],
}

function makeRecord(id: string, date: string, weight: number): RecordRead {
  return {
    id,
    exercise_id: 'abc',
    user_id: 'u1',
    exercise_name: 'Bench Press',
    recorded_at: date,
    weight_unit_used: 'LB',
    distance_unit_used: null,
    sets: [{ reps: 5, weight }],
  }
}

function jsonResponse(data: unknown, status = 200) {
  return Promise.resolve({
    ok: status < 300,
    status,
    json: () => Promise.resolve(data),
  })
}

function renderPage(store: RecordRead[]) {
  vi.stubGlobal(
    'fetch',
    vi.fn((url: string, init?: RequestInit) => {
      const method = init?.method ?? 'GET'

      if (url === '/api/exercises' && method === 'GET') {
        return jsonResponse([exercise])
      }
      if (url.startsWith('/api/exercises/abc/records') && method === 'GET') {
        // Covers both the table (limit=10) and chart (limit=100) fetches
        return jsonResponse({ items: [...store], total: store.length, links: null })
      }
      if (url.startsWith('/api/exercises/abc/records/') && method === 'PATCH') {
        const id = url.split('/api/exercises/abc/records/')[1]
        const body = JSON.parse(String(init?.body))
        const idx = store.findIndex((r) => r.id === id)
        if (idx !== -1) store[idx] = { ...store[idx], ...body }
        return jsonResponse(store[idx])
      }
      if (url.startsWith('/api/exercises/abc/records/') && method === 'DELETE') {
        const id = url.split('/api/exercises/abc/records/')[1]
        const idx = store.findIndex((r) => r.id === id)
        if (idx !== -1) store.splice(idx, 1)
        // Backend returns 204 no content — empty body, json() would throw
        return Promise.resolve({
          ok: true,
          status: 204,
          json: () => Promise.reject(new SyntaxError('Unexpected end of JSON input')),
        })
      }
      return jsonResponse({ detail: 'not found' }, 404)
    }),
  )

  // `use(params)` suspends until the promise resolves. Rendering inside an
  // awaited async `act` flushes that microtask so React can resume the tree.
  return act(async () => {
    render(
      <Suspense fallback={null}>
        <ExerciseDetailPage params={Promise.resolve({ id: 'abc' })} />
      </Suspense>,
    )
  })
}

afterEach(() => {
  vi.unstubAllGlobals()
  document.body.innerHTML = ''
})

describe('ExerciseDetailPage record actions', () => {
  it('renders edit and delete buttons on each record row', async () => {
    const store = [
      makeRecord('rec1', '2025-01-15T12:00:00', 135),
      makeRecord('rec2', '2025-01-10T12:00:00', 135),
    ]
    await renderPage(store)

    await waitFor(() => {
      expect(screen.getAllByRole('button', { name: /edit record/i })).toHaveLength(2)
    })
    expect(screen.getAllByRole('button', { name: /delete record/i })).toHaveLength(2)
  })

  it('clicking edit opens the modal pre-populated with that record', async () => {
    const store = [
      makeRecord('rec1', '2025-01-15T12:00:00', 135),
      makeRecord('rec2', '2025-01-10T12:00:00', 135),
    ]
    await renderPage(store)

    await waitFor(() => {
      expect(screen.getAllByRole('button', { name: /edit record/i })).toHaveLength(2)
    })

    fireEvent.click(screen.getAllByRole('button', { name: /edit record/i })[0])

    const dialog = screen.getByRole('dialog')
    expect(within(dialog).getByRole('heading', { name: /edit record/i })).toBeInTheDocument()
    expect(within(dialog).getByLabelText(/weight unit/i)).toHaveValue('LB')
    expect(within(dialog).getByPlaceholderText('Reps')).toHaveValue(5)
    expect(within(dialog).getByPlaceholderText('Weight')).toHaveValue(135)
  })

  it('confirming delete removes the record row from the table', async () => {
    const store = [
      makeRecord('rec1', '2025-01-15T12:00:00', 135),
      makeRecord('rec2', '2025-01-10T12:00:00', 135),
    ]
    await renderPage(store)

    await waitFor(() => {
      expect(screen.getAllByRole('button', { name: /delete record/i })).toHaveLength(2)
    })

    fireEvent.click(screen.getAllByRole('button', { name: /delete record/i })[0])

    await waitFor(() => {
      expect(
        screen.getByText(/This will permanently delete this workout log/),
      ).toBeInTheDocument()
    })

    fireEvent.click(screen.getByRole('button', { name: /confirm delete/i }))

    // Mutation succeeds → query invalidation refetches → the Jan 15 row is gone
    await waitFor(() => {
      expect(screen.queryByText(/Jan 15, 2025/)).not.toBeInTheDocument()
    })
    expect(screen.getByText(/Jan 10, 2025/)).toBeInTheDocument()
  })

  it('submitting an edit updates the record row after refresh', async () => {
    const store = [makeRecord('rec1', '2025-01-15T12:00:00', 135)]
    await renderPage(store)

    await waitFor(() => {
      expect(screen.getAllByRole('button', { name: /edit record/i })).toHaveLength(1)
    })

    fireEvent.click(screen.getByRole('button', { name: /edit record/i }))

    const dialog = screen.getByRole('dialog')
    fireEvent.change(within(dialog).getByPlaceholderText('Weight'), { target: { value: '100' } })
    fireEvent.click(within(dialog).getByRole('button', { name: /^save$/i }))

    await waitFor(() => {
      expect(screen.getByText(/100 lbs/)).toBeInTheDocument()
      expect(screen.queryByText(/135/)).not.toBeInTheDocument()
    })
  })
})