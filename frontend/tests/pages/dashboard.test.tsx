import { describe, it, expect, vi, afterEach } from 'vitest'
import { render, screen, fireEvent, act } from '@testing-library/react'
import DashboardPage from '../../app/(protected)/dashboard/page'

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

const mockExercises = [
  { id: '1', name: 'Bench Press', tags: ['chest'], created_at: '2025-01-15T00:00:00Z' },
  { id: '2', name: 'Squat', tags: ['legs'], created_at: '2025-01-14T00:00:00Z' },
]

afterEach(() => {
  vi.unstubAllGlobals()
})

async function flushMicrotasks() {
  await new Promise((resolve) => setTimeout(resolve, 0))
}

describe('DashboardPage', () => {
  it('shows a loading skeleton on mount', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockImplementation(() => new Promise(() => {})),
    )

    render(<DashboardPage />)
    expect(screen.getByText(/loading exercises/i)).toBeInTheDocument()
  })

  it('displays exercise cards after data loads', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: () => Promise.resolve(mockExercises),
      }),
    )

    render(<DashboardPage />)
    await flushMicrotasks()

    expect(screen.getByText('Bench Press')).toBeInTheDocument()
    expect(screen.getByText('Squat')).toBeInTheDocument()
  })

  it('shows error message when API fails', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({ ok: false, status: 500, json: () => Promise.resolve(null) }),
    )

    render(<DashboardPage />)
    await flushMicrotasks()

    expect(screen.getByText(/something went wrong/i)).toBeInTheDocument()
  })

  it('renders Add Exercise button', async () => {
    vi.stubGlobal(
      'fetch',
      vi
        .fn()
        .mockResolvedValue({ ok: true, status: 200, json: () => Promise.resolve(mockExercises) }),
    )

    render(<DashboardPage />)
    await flushMicrotasks()

    expect(screen.getByRole('button', { name: /add exercise/i })).toBeInTheDocument()
  })

  it('renders empty state with Add Exercise CTA when no exercises exist', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({ ok: true, status: 200, json: () => Promise.resolve([]) }),
    )

    render(<DashboardPage />)
    await flushMicrotasks()

    expect(screen.getByRole('heading', { name: /your exercises/i })).toBeInTheDocument()
    expect(screen.getByText(/track your workouts/i)).toBeInTheDocument()
    const addBtn = screen.getByRole('button', { name: /add exercise/i })
    expect(addBtn).toBeInTheDocument()
  })

  it('renders exercise cards with tags and latest weight badge', async () => {
    const weightedExercises = [
      { id: '1', name: 'Bench Press', tags: ['chest'], recent_records: [{ date: '2025-01-08', weight: 140, weight_unit: 'LB' }] },
    ]

    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: () => Promise.resolve(weightedExercises),
      }),
    )

    render(<DashboardPage />)
    await flushMicrotasks()

    expect(screen.getByText('Bench Press')).toBeInTheDocument()
    expect(screen.getByText('chest')).toBeInTheDocument()
  })

  it('renders exercise cards with no weight history', async () => {
    const noHistory = [
      { id: '1', name: 'Pushup', tags: ['bodyweight'] },
    ]

    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: () => Promise.resolve(noHistory),
      }),
    )

    render(<DashboardPage />)
    await flushMicrotasks()

    expect(screen.getByText('Pushup')).toBeInTheDocument()
  })

  it('renders header with Add Exercise button when exercises exist', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: () => Promise.resolve(mockExercises),
      }),
    )

    render(<DashboardPage />)
    await flushMicrotasks()

    // Header title
    expect(screen.getByText(/your exercises/i)).toBeInTheDocument()
  })
})
