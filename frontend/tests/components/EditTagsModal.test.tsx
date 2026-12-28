/**
 * Seam 2 — EditTagsModal component tests.
 * The modal is "smart": it owns its API call via useUpdateExercise.
 * We stub the app's network boundary (@/lib/api-client) and use a real QueryClient.
 */

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { EditTagsModal } from '../../components/EditTagsModal'
import { updateExercise } from '@/lib/api-client'

// Mock factory must cover every export the module graph touches
// (useExercises.ts imports getExercises / createExercise too).
vi.mock('@/lib/api-client', () => ({
  getExercises: vi.fn(),
  createExercise: vi.fn(),
  updateExercise: vi.fn(),
}))

const mockExercise = {
  id: 'abc',
  user_id: 'u1',
  name: 'Bench Press',
  tags: ['chest', 'compound', 'strength'],
  created_at: '2025-01-01T00:00:00Z',
}

function renderModal(
  props: {
    exerciseId: string
    tags: string[]
    onClose: () => void
    onSuccess?: () => void
  } = { exerciseId: 'abc', tags: ['chest', 'compound'], onClose: () => {} },
) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  const utils = render(
    <QueryClientProvider client={client}>
      <EditTagsModal {...props} />
    </QueryClientProvider>,
  )
  return utils
}

beforeEach(() => {
  vi.mocked(updateExercise).mockReset()
})

afterEach(() => {
  document.body.innerHTML = ''
})

describe('EditTagsModal', () => {
  it('renders with the current tags as chips', () => {
    renderModal()
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    expect(screen.getByText('chest')).toBeInTheDocument()
    expect(screen.getByText('compound')).toBeInTheDocument()
  })

  it('removes a tag chip when its × button is clicked', () => {
    renderModal()
    fireEvent.click(screen.getByRole('button', { name: /remove chest/i }))
    expect(screen.queryByText('chest')).not.toBeInTheDocument()
    expect(screen.getByText('compound')).toBeInTheDocument()
  })

  it('submits the full tag list including newly added tags', async () => {
    vi.mocked(updateExercise).mockResolvedValue(mockExercise)
    const onClose = vi.fn()
    renderModal({ exerciseId: 'abc', tags: ['chest', 'compound'], onClose })

    fireEvent.change(screen.getByLabelText(/new tag/i), { target: { value: 'strength' } })
    fireEvent.click(screen.getByRole('button', { name: /save/i }))

    await waitFor(() => {
      expect(updateExercise).toHaveBeenCalledWith('abc', ['chest', 'compound', 'strength'])
    })
  })

  it('closes and reports success when the update succeeds', async () => {
    vi.mocked(updateExercise).mockResolvedValue(mockExercise)
    const onClose = vi.fn()
    const onSuccess = vi.fn()
    renderModal({ exerciseId: 'abc', tags: ['chest'], onClose, onSuccess })

    fireEvent.click(screen.getByRole('button', { name: /save/i }))

    await waitFor(() => {
      expect(onClose).toHaveBeenCalledTimes(1)
      expect(onSuccess).toHaveBeenCalledTimes(1)
    })
  })

  it('shows an inline error when the API fails', async () => {
    vi.mocked(updateExercise).mockRejectedValue(new Error('API error 403: You do not own this exercise'))
    const onClose = vi.fn()
    renderModal({ exerciseId: 'abc', tags: ['chest'], onClose })

    fireEvent.click(screen.getByRole('button', { name: /save/i }))

    await waitFor(() => {
      expect(screen.getByText(/API error 403/)).toBeInTheDocument()
    })
    expect(onClose).not.toHaveBeenCalled()
  })

  it('cancel closes without calling the API', () => {
    const onClose = vi.fn()
    renderModal({ exerciseId: 'abc', tags: ['chest'], onClose })
    fireEvent.click(screen.getByRole('button', { name: /cancel/i }))
    expect(onClose).toHaveBeenCalledTimes(1)
    expect(updateExercise).not.toHaveBeenCalled()
  })
})
