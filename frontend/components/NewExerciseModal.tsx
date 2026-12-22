/**
 * NewExerciseModal — centered form for creating a new exercise.
 * Fields: name (required), tags (comma-separated).
 */

'use client'

import { useEffect, useRef, useState } from 'react'

interface NewExerciseModalProps {
  onClose: () => void
  onSubmit: (name: string, tags: string[]) => void
}

export function NewExerciseModal({ onClose, onSubmit }: NewExerciseModalProps) {
  const [name, setName] = useState('')
  const [tagInput, setTagInput] = useState('')
  const overlayRef = useRef<HTMLDivElement>(null)

  // Focus the name input on mount
  useEffect(() => {
    document.getElementById('exercise-name-input')?.focus()
  }, [])

  // ESC key closes the modal (document-level listener since the div isn't focusable)
  useEffect(() => {
    function handleKeydown(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', handleKeydown)
    return () => document.removeEventListener('keydown', handleKeydown)
  }, [onClose])

  function handleOverlayClick(e: React.MouseEvent) {
    if (e.target === overlayRef.current) onClose()
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    const trimmed = name.trim()
    if (!trimmed) return
    const tags = tagInput
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean)
    onSubmit(trimmed, tags)
  }

  const tags = tagInput
    .split(',')
    .map((t) => t.trim())
    .filter(Boolean)

  return (
    <div
      ref={overlayRef}
      role="dialog"
      aria-modal="true"
      aria-label="Create new exercise"
      className="fixed inset-0 z-50 flex items-center justify-center bg-third/80 px-4"
      onClick={handleOverlayClick}
    >
      <div className="w-full max-w-md rounded-xl border border-primary/10 bg-secondary p-6 shadow-lg">
        <h2 className="mb-5 text-2xl font-bold text-primary">New Exercise</h2>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Name */}
          <div>
            <label
              htmlFor="exercise-name-input"
              className="mb-1 block text-sm font-medium text-fourth"
            >
              Exercise Name
            </label>
            <input
              id="exercise-name-input"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Bench Press"
              required
              className="w-full rounded-lg border border-primary/20 bg-third px-3 py-2 text-primary placeholder-fourth/40 focus:border-primary/50 focus:outline-none focus:ring-1 focus:ring-primary/30"
            />
          </div>

          {/* Tags */}
          <div>
            <label
              htmlFor="exercise-tags-input"
              className="mb-1 block text-sm font-medium text-fourth"
            >
              Tags (comma-separated)
            </label>
            <input
              id="exercise-tags-input"
              type="text"
              value={tagInput}
              onChange={(e) => setTagInput(e.target.value)}
              placeholder="e.g. chest, compound"
              className="w-full rounded-lg border border-primary/20 bg-third px-3 py-2 text-primary placeholder-fourth/40 focus:border-primary/50 focus:outline-none focus:ring-1 focus:ring-primary/30"
            />
            {tags.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {tags.map((tag, i) => (
                  <span
                    key={i}
                    className="rounded-full bg-primary/15 px-2.5 py-0.5 text-xs font-medium text-primary"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* Actions */}
          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg px-4 py-2 text-sm font-medium text-fourth hover:text-primary transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!name.trim()}
              className="rounded-lg bg-primary px-5 py-2 text-sm font-bold text-third transition-colors hover:bg-fourth disabled:opacity-40"
            >
              Create
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
