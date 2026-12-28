/**
 * Seam 2 — EditRecordModal component tests.
 * Pre-populated form (weight unit, conditional distance unit, sets editor).
 * Network boundary (@/lib/api-client) is stubbed; real QueryClient per test.
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { EditRecordModal } from '../../components/EditRecordModal'
import { updateRecord } from '@/lib/api-client'
import type { RecordRead } from '@/lib/types'

// Mock factory must cover every export the module graph touches
// (useRecords.ts imports getRecords / createRecord / deleteRecord too).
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

const strengthRecord: RecordRead = {
  id: 'rec1',
  exercise_id: 'ex1',
  user_id: 'u1',
  exercise_name: 'Bench Press',
  recorded_at: '2025-01-15T12:00:00',
  weight_unit_used: 'LB',
  distance_unit_used: null,
  sets: [{ reps: 5, weight: 135 }],
}

const cardioRecord: RecordRead = {
  id: 'rec2',
  exercise_id: 'ex2',
  user_id: 'u1',
  exercise_name: 'Running',
  recorded_at: '2025-01-15T12:00:00',
  weight_unit_used: 'LB',
  distance_unit_used: 'MI',
  sets: [{ reps: 1, weight: 0 }],
}

function renderModal(
  props: {
    record?: RecordRead
    tags?: string[]
    onClose?: () => void
  } = {},
) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  return render(
    <QueryClientProvider client={client}>
      <EditRecordModal
        exerciseId={props.record?.exercise_id ?? 'ex1'}
        record={props.record ?? strengthRecord}
        tags={props.tags ?? ['chest', 'compound']}
        onClose={props.onClose ?? (() => {})}
      />
    </QueryClientProvider>,
  )
}

beforeEach(() => {
  vi.mocked(updateRecord).mockReset()
})

afterEach(() => {
  document.body.innerHTML = ''
})

describe('EditRecordModal', () => {
  it('opens with the record data pre-populated', () => {
    renderModal()

    expect(screen.getByRole('dialog')).toBeInTheDocument()
    expect(screen.getByLabelText(/weight unit/i)).toHaveValue('LB')
    // Number inputs are compared by valueAsNumber in jest-dom
    expect(screen.getByPlaceholderText('Reps')).toHaveValue(5)
    expect(screen.getByPlaceholderText('Weight')).toHaveValue(135)
  })

  it('shows the distance unit selector pre-filled for cardio exercises', () => {
    renderModal({ record: cardioRecord, tags: ['cardio'] })
    expect(screen.getByLabelText(/distance unit/i)).toHaveValue('MI')
  })

  it('hides the distance unit selector for strength exercises', () => {
    renderModal()
    expect(screen.queryByLabelText(/distance unit/i)).not.toBeInTheDocument()
  })

  it('submits the edited payload via PATCH', async () => {
    vi.mocked(updateRecord).mockResolvedValue({ ...strengthRecord, sets: [{ reps: 5, weight: 100 }] })
    renderModal()

    fireEvent.change(screen.getByPlaceholderText('Weight'), { target: { value: '100' } })
    fireEvent.click(screen.getByRole('button', { name: /^save$/i }))

    await waitFor(() => {
      expect(updateRecord).toHaveBeenCalledWith('ex1', 'rec1', {
        weight_unit_used: 'LB',
        distance_unit_used: null,
        sets: [{ reps: 5, weight: 100 }],
      })
    })
  })

  it('closes on success', async () => {
    vi.mocked(updateRecord).mockResolvedValue(strengthRecord)
    const onClose = vi.fn()
    renderModal({ onClose })

    fireEvent.click(screen.getByRole('button', { name: /^save$/i }))

    await waitFor(() => {
      expect(onClose).toHaveBeenCalledTimes(1)
    })
  })

  it('shows an inline error on failure and stays open', async () => {
    vi.mocked(updateRecord).mockRejectedValue(new Error('API error 422: Cardio requires distance'))
    const onClose = vi.fn()
    renderModal({ onClose })

    fireEvent.click(screen.getByRole('button', { name: /^save$/i }))

    await waitFor(() => {
      expect(screen.getByText(/API error 422/)).toBeInTheDocument()
    })
    expect(onClose).not.toHaveBeenCalled()
  })

  it('cancel closes without calling the API', () => {
    const onClose = vi.fn()
    renderModal({ onClose })

    fireEvent.click(screen.getByRole('button', { name: /cancel/i }))

    expect(onClose).toHaveBeenCalledTimes(1)
    expect(updateRecord).not.toHaveBeenCalled()
  })
})