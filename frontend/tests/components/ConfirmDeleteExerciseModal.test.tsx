/**
 * Seam 2 — ConfirmDeleteExerciseModal component tests.
 * The modal pre-fetches the dependent-record count on mount (records endpoint,
 * limit=1) and confirms deletion via useDeleteExercise.
 * Network boundary (@/lib/api-client) is stubbed; real QueryClient per test.
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ConfirmDeleteExerciseModal } from '../../components/ConfirmDeleteExerciseModal'
import { getRecords, deleteExercise } from '@/lib/api-client'
import type { PaginatedRecords } from '@/lib/types'

// Mock factory must cover every export the module graph touches.
vi.mock('@/lib/api-client', () => ({
  getExercises: vi.fn(),
  createExercise: vi.fn(),
  updateExercise: vi.fn(),
  deleteExercise: vi.fn(),
  getRecords: vi.fn(),
}))

function mockPage(total: number): PaginatedRecords {
  return { items: [], total, links: null }
}

function renderModal(
  props: {
    exerciseId?: string
    exerciseName?: string
    onClose?: () => void
    onSuccess?: () => void
  } = {},
) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  return render(
    <QueryClientProvider client={client}>
      <ConfirmDeleteExerciseModal
        exerciseId="abc"
        exerciseName="Bench Press"
        onClose={props.onClose ?? (() => {})}
        onSuccess={props.onSuccess}
      />
    </QueryClientProvider>,
  )
}

beforeEach(() => {
  vi.mocked(getRecords).mockReset()
  vi.mocked(deleteExercise).mockReset()
  vi.mocked(getRecords).mockResolvedValue(mockPage(7))
})

afterEach(() => {
  document.body.innerHTML = ''
})

describe('ConfirmDeleteExerciseModal', () => {
  it('shows the exercise name and the pre-fetched dependent record count', async () => {
    renderModal()

    await waitFor(() => {
      expect(
        screen.getByText(/Deleting 'Bench Press' will remove 7 workout logs/),
      ).toBeInTheDocument()
    })
    expect(getRecords).toHaveBeenCalledWith('abc', { limit: 1 })
  })

  it('falls back to a generic warning when the count fetch fails', async () => {
    vi.mocked(getRecords).mockRejectedValue(new Error('API error 500'))
    renderModal()

    await waitFor(() => {
      expect(
        screen.getByText(
          /Deleting 'Bench Press' will permanently remove this exercise and all of its workout logs/,
        ),
      ).toBeInTheDocument()
    })
  })

  it('confirming sends DELETE and reports success', async () => {
    vi.mocked(deleteExercise).mockResolvedValue({ id: 'abc', deleted_count: 7 })
    const onClose = vi.fn()
    const onSuccess = vi.fn()
    renderModal({ onClose, onSuccess })

    fireEvent.click(screen.getByRole('button', { name: /confirm delete/i }))

    await waitFor(() => {
      expect(deleteExercise).toHaveBeenCalledWith('abc')
      expect(onClose).toHaveBeenCalledTimes(1)
      expect(onSuccess).toHaveBeenCalledTimes(1)
    })
  })

  it('cancel closes the modal without deleting', () => {
    const onClose = vi.fn()
    renderModal({ onClose })

    fireEvent.click(screen.getByRole('button', { name: /cancel/i }))

    expect(onClose).toHaveBeenCalledTimes(1)
    expect(deleteExercise).not.toHaveBeenCalled()
  })

  it('shows an inline error when the delete fails', async () => {
    vi.mocked(deleteExercise).mockRejectedValue(new Error('API error 403: Not your exercise'))
    const onClose = vi.fn()
    renderModal({ onClose })

    fireEvent.click(screen.getByRole('button', { name: /confirm delete/i }))

    await waitFor(() => {
      expect(screen.getByText(/API error 403/)).toBeInTheDocument()
    })
    expect(onClose).not.toHaveBeenCalled()
  })
})