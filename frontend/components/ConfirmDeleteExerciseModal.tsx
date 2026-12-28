/**
 * ConfirmDeleteExerciseModal — delete confirmation for an exercise.
 * Pre-fetches the dependent-record count on mount (records endpoint, limit=1 —
 * the backend only reports deleted_count *after* deleting) and confirms via
 * useDeleteExercise (DELETE /api/exercises/{id}).
 */

'use client'

import { useState, useEffect } from 'react'
import { useQuery } from '@tanstack/react-query'

import { getRecords as apiGetRecords } from '@/lib/api-client'
import { useDeleteExercise } from '@/hooks/useExercises'

interface ConfirmDeleteExerciseModalProps {
  exerciseId: string
  exerciseName: string
  /** Callback fired when the modal closes. */
  onClose: () => void
  /** Callback fired after a successful delete (parent reloads its list). */
  onSuccess?: () => void
}

export function ConfirmDeleteExerciseModal({
  exerciseId,
  exerciseName,
  onClose,
  onSuccess,
}: ConfirmDeleteExerciseModalProps) {
  const deleteMutation = useDeleteExercise()
  const [error, setError] = useState<string | null>(null)

  // Pre-fetch dependent-record count — limit=1, we only need `total`.
  const countQuery = useQuery({
    queryKey: ['exercise-record-count', exerciseId],
    queryFn: () => apiGetRecords(exerciseId, { limit: 1 }),
  })

  // Handle ESC key to close
  useEffect(() => {
    function handleKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [onClose])

  function handleConfirm() {
    setError(null)
    deleteMutation.mutate(exerciseId, {
      onError: (err) => {
        setError(err.message || 'Failed to delete exercise')
      },
      onSuccess: () => {
        onSuccess?.()
        onClose()
      },
    })
  }

  const recordCount = countQuery.data?.total

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 z-40 bg-third/80 backdrop-blur-sm"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Modal */}
      <div
        className="fixed inset-0 z-50 flex items-center justify-center p-4"
        role="dialog"
        aria-modal="true"
        aria-label="Delete exercise"
      >
        <div className="w-full max-w-md rounded-2xl border border-primary/15 bg-secondary shadow-2xl">
          {/* Header */}
          <div className="flex items-center justify-between border-b border-primary/10 px-6 py-4">
            <h2 className="text-xl font-bold text-primary">Delete Exercise</h2>
            <button
              onClick={onClose}
              className="rounded-lg p-1.5 text-fourth transition-colors hover:bg-primary/10 hover:text-primary"
              aria-label="Close"
            >
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
            </button>
          </div>

          {/* Body */}
          <div className="px-6 py-5">
            <p className="mb-4 text-sm text-primary">
              {recordCount !== undefined ? (
                <>
                  Deleting &apos;{exerciseName}&apos; will remove {recordCount} workout log
                  {recordCount === 1 ? '' : 's'}.
                </>
              ) : (
                <>
                  Deleting &apos;{exerciseName}&apos; will permanently remove this exercise and all of
                  its workout logs.
                </>
              )}
            </p>

            {error && (
              <div className="mb-4 rounded-lg border border-red-500/30 bg-red-950/40 px-4 py-3 text-sm text-red-300">
                {error}
              </div>
            )}

            {/* Actions */}
            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded-lg border border-primary/20 px-4 py-2.5 text-sm font-medium text-fourth transition-colors hover:bg-primary/10 hover:text-primary"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirm}
                disabled={deleteMutation.isPending}
                className="rounded-lg bg-red-600 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-red-700 disabled:opacity-50"
              >
                {deleteMutation.isPending ? 'Deleting…' : 'Confirm Delete'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}