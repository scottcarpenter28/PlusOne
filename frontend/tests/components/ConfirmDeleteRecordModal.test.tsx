/**
 * Seam 2 — ConfirmDeleteRecordModal component tests.
 * Confirms deletion via useDeleteRecord (DELETE → backend 204 no-content).
 * Network boundary (@/lib/api-client) is stubbed; real QueryClient per test.
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ConfirmDeleteRecordModal } from '../../components/ConfirmDeleteRecordModal'
import { deleteRecord } from '@/lib/api-client'
import type { RecordRead } from '@/lib/types'

// Mock factory must cover every export the module graph touches
// (useRecords.ts imports getRecords / createRecord too).
vi.mock('@/lib/api-client', () => ({
  getExercises: vi.fn(),
  createExercise: vi.fn(),
  updateExercise: vi.fn(),
  deleteExercise: vi.fn(),
  getRecords: vi.fn(),
  createRecord: vi.fn(),
  updateRecord: vi.fn(),
  deleteRecord: vi.fn(),
}))

const mockRecord: RecordRead = {
  id: 'rec1',
  exercise_id: 'ex1',
  user_id: 'u1',
  exercise_name: 'Bench Press',
  recorded_at: '2025-01-15T12:00:00',
  weight_unit_used: 'LB',
  distance_unit_used: null,
  sets: [{ reps: 5, weight: 135 }],
}

function renderModal(
  props: { onClose?: () => void } = {},
) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  return render(
    <QueryClientProvider client={client}>
      <ConfirmDeleteRecordModal exerciseId="ex1" record={mockRecord} onClose={props.onClose ?? (() => {})} />
    </QueryClientProvider>,
  )
}

beforeEach(() => {
  vi.mocked(deleteRecord).mockReset()
})

afterEach(() => {
  document.body.innerHTML = ''
})

describe('ConfirmDeleteRecordModal', () => {
  it('shows the confirmation message', () => {
    renderModal()
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    expect(screen.getByText(/This will permanently delete this workout log/)).toBeInTheDocument()
  })

  it('cancel closes the modal without deleting', () => {
    const onClose = vi.fn()
    renderModal({ onClose })

    fireEvent.click(screen.getByRole('button', { name: /cancel/i }))

    expect(onClose).toHaveBeenCalledTimes(1)
    expect(deleteRecord).not.toHaveBeenCalled()
  })

  it('confirming deletes the record and closes', async () => {
    vi.mocked(deleteRecord).mockResolvedValue(undefined)
    const onClose = vi.fn()
    renderModal({ onClose })

    fireEvent.click(screen.getByRole('button', { name: /confirm delete/i }))

    await waitFor(() => {
      expect(deleteRecord).toHaveBeenCalledWith('ex1', 'rec1')
      expect(onClose).toHaveBeenCalledTimes(1)
    })
  })
})