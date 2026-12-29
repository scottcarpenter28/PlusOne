/**
 * ConfirmDeleteRecordModal — delete confirmation for a single workout record.
 * Confirms via useDeleteRecord (DELETE → backend returns 204 no content);
 * the record list refreshes through query invalidation.
 */

'use client'

import { useState, useEffect } from 'react'

import { useDeleteRecord } from '@/hooks/useRecords'
import type { RecordRead } from '@/lib/types'

interface ConfirmDeleteRecordModalProps {
  exerciseId: string
  /** The record being deleted. */
  record: RecordRead
  /** Callback fired when the modal closes. */
  onClose: () => void
}

export function ConfirmDeleteRecordModal({ exerciseId, record, onClose }: ConfirmDeleteRecordModalProps) {
  const deleteMutation = useDeleteRecord(exerciseId)
  const [error, setError] = useState<string | null>(null)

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
    deleteMutation.mutate(record.id, {
      onError: (err) => {
        setError(err.message || 'Failed to delete record')
      },
      onSuccess: () => {
        onClose()
      },
    })
  }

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
        aria-label="Delete workout record"
      >
        <div className="w-full max-w-md rounded-2xl border border-primary/15 bg-secondary shadow-2xl">
          {/* Header */}
          <div className="flex items-center justify-between border-b border-primary/10 px-6 py-4">
            <h2 className="text-xl font-bold text-primary">Delete Record</h2>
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
              This will permanently delete this workout log.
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