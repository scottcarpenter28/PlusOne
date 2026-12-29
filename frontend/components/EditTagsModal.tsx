/**
 * EditTagsModal — edit the tags on an existing exercise.
 * Current tags render as removable chips; a text input adds new ones.
 * Submits via useUpdateExercise (PATCH /api/exercises/{id}).
 */

'use client'

import { useState, useEffect } from 'react'

import { useUpdateExercise } from '@/hooks/useExercises'

interface EditTagsModalProps {
  exerciseId: string
  /** Current tags on the exercise (pre-populates the chip list). */
  tags: string[]
  /** Callback fired when the modal closes. */
  onClose: () => void
  /** Callback fired after a successful update (parent refreshes its data). */
  onSuccess?: () => void
}

export function EditTagsModal({ exerciseId, tags, onClose, onSuccess }: EditTagsModalProps) {
  const updateMutation = useUpdateExercise()

  const [currentTags, setCurrentTags] = useState<string[]>(tags)
  const [newTag, setNewTag] = useState('')
  const [error, setError] = useState<string | null>(null)

  // Handle ESC key to close
  useEffect(() => {
    function handleKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [onClose])

  function addTag() {
    const trimmed = newTag.trim()
    if (trimmed && !currentTags.includes(trimmed)) {
      setCurrentTags((prev) => [...prev, trimmed])
    }
    setNewTag('')
  }

  function removeTag(tag: string) {
    setCurrentTags((prev) => prev.filter((t) => t !== tag))
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)

    // Include any tag typed but not yet added
    const trimmed = newTag.trim()
    const finalTags = trimmed && !currentTags.includes(trimmed) ? [...currentTags, trimmed] : currentTags

    updateMutation.mutate(
      { id: exerciseId, tags: finalTags },
      {
        onError: (err) => {
          setError(err.message || 'Failed to update exercise')
        },
        onSuccess: () => {
          onSuccess?.()
          onClose()
        },
      },
    )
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
        aria-label="Edit exercise tags"
      >
        <div className="w-full max-w-md rounded-2xl border border-primary/15 bg-secondary shadow-2xl">
          {/* Header */}
          <div className="flex items-center justify-between border-b border-primary/10 px-6 py-4">
            <h2 className="text-xl font-bold text-primary">Edit Tags</h2>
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
          <form onSubmit={handleSubmit} className="px-6 py-5">
            {/* Current tags as chips */}
            <div className="mb-4">
              <label className="mb-1.5 block text-sm font-medium text-primary">Current tags</label>
              <div className="flex flex-wrap gap-2">
                {currentTags.length === 0 && (
                  <span className="text-sm text-fourth/60 italic">No tags yet</span>
                )}
                {currentTags.map((tag) => (
                  <span
                    key={tag}
                    className="inline-flex items-center gap-1 rounded-full border border-primary/20 bg-third px-3 py-1 text-sm text-primary"
                  >
                    {tag}
                    <button
                      type="button"
                      onClick={() => removeTag(tag)}
                      aria-label={`Remove ${tag}`}
                      className="text-fourth transition-colors hover:text-red-400"
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            </div>

            {/* New tag input */}
            <div className="mb-4">
              <label htmlFor="new-tag" className="mb-1.5 block text-sm font-medium text-primary">
                New tag
              </label>
              <div className="flex gap-2">
                <input
                  id="new-tag"
                  type="text"
                  value={newTag}
                  onChange={(e) => setNewTag(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault()
                      addTag()
                    }
                  }}
                  placeholder="e.g. strength"
                  className="flex-1 rounded-lg border border-primary/20 bg-third px-3 py-2.5 text-primary focus:border-fourth focus:outline-none focus:ring-1 focus:ring-fourth/30"
                />
                <button
                  type="button"
                  onClick={addTag}
                  disabled={!newTag.trim()}
                  className="rounded-lg border border-primary/20 px-3 py-2.5 text-sm font-medium text-fourth transition-colors hover:bg-primary/10 hover:text-primary disabled:opacity-50"
                >
                  Add
                </button>
              </div>
            </div>

            {/* Error */}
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
                type="submit"
                disabled={updateMutation.isPending}
                className="rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-third transition-colors hover:bg-fourth disabled:opacity-50"
              >
                {updateMutation.isPending ? 'Saving…' : 'Save'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </>
  )
}