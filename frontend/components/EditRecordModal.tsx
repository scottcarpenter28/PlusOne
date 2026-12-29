/**
 * EditRecordModal — edit form for an existing exercise record.
 * Pre-populated: weight unit, distance unit (cardio only), set rows.
 * No date field — the backend RecordUpdate rejects recorded_at.
 * Submits via useUpdateRecord (PATCH /api/exercises/{eid}/records/{rid}).
 */

'use client'

import { useState, useEffect } from 'react'

import { useUpdateRecord } from '@/hooks/useRecords'
import { isCardioExercise } from '@/lib/utils'
import type { RecordRead } from '@/lib/types'

interface EditRecordModalProps {
  exerciseId: string
  /** The record being edited (pre-populates the form). */
  record: RecordRead
  /** Tags on the current exercise (determines if distance unit is shown). */
  tags: string[]
  /** Callback fired when the modal closes. */
  onClose: () => void
}

interface EditSet {
  reps: number
  weight: number
}

export function EditRecordModal({ exerciseId, record, tags, onClose }: EditRecordModalProps) {
  const updateMutation = useUpdateRecord(exerciseId)
  const isCardio = isCardioExercise(tags)

  // Pre-populated form state
  const [weightUnit, setWeightUnit] = useState<'LB' | 'KG'>(record.weight_unit_used)
  const [distanceUnit, setDistanceUnit] = useState<'MI' | 'KM'>(record.distance_unit_used ?? 'MI')
  const [sets, setSets] = useState<EditSet[]>(
    record.sets.map((s) => ({ reps: s.reps, weight: s.weight })),
  )
  const [error, setError] = useState<string | null>(null)

  // Handle ESC key to close
  useEffect(() => {
    function handleKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [onClose])

  function addSet() {
    setSets((prev) => [...prev, { reps: 0, weight: 0 }])
  }

  function removeSet(index: number) {
    setSets((prev) => prev.filter((_, i) => i !== index))
  }

  function updateSet(index: number, field: 'reps' | 'weight', value: number) {
    setSets((prev) => prev.map((s, i) => (i === index ? { ...s, [field]: value } : s)))
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)

    // Validate sets — at least one with reps > 0 or weight > 0
    const validSets = sets.filter((s) => s.reps > 0 || s.weight > 0)
    if (validSets.length === 0) {
      setError('At least one set needs a rep count or weight value.')
      return
    }

    // Cardio exercises require a distance unit (mirrors the backend's 422 rule)
    if (isCardio && !distanceUnit) {
      setError('Distance unit is required for cardio exercises.')
      return
    }

    const payload = {
      weight_unit_used: weightUnit,
      distance_unit_used: isCardio ? distanceUnit : null,
      sets: sets.map((s) => ({
        reps: Math.max(0, s.reps),
        weight: Math.max(0, s.weight),
      })),
    }

    updateMutation.mutate(
      { recordId: record.id, data: payload },
      {
        onError: (err) => {
          setError(err.message || 'Failed to update record')
        },
        onSuccess: () => {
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
        aria-label="Edit exercise record"
      >
        <div className="w-full max-w-xl rounded-2xl border border-primary/15 bg-secondary shadow-2xl">
          {/* Header */}
          <div className="flex items-center justify-between border-b border-primary/10 px-6 py-4">
            <h2 className="text-xl font-bold text-primary">Edit Record</h2>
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
            {/* Weight unit */}
            <div className="mb-4">
              <label
                htmlFor="edit-weight-unit"
                className="mb-1.5 block text-sm font-medium text-primary"
              >
                Weight Unit *
              </label>
              <select
                id="edit-weight-unit"
                value={weightUnit}
                onChange={(e) => setWeightUnit(e.target.value as 'LB' | 'KG')}
                className="w-full rounded-lg border border-primary/20 bg-third px-3 py-2.5 text-primary focus:border-fourth focus:outline-none focus:ring-1 focus:ring-fourth/30"
              >
                <option value="LB">Pounds (LB)</option>
                <option value="KG">Kilograms (KG)</option>
              </select>
            </div>

            {/* Distance unit — conditional for cardio */}
            {isCardio && (
              <div className="mb-4">
                <label
                  htmlFor="edit-distance-unit"
                  className="mb-1.5 block text-sm font-medium text-primary"
                >
                  Distance Unit *
                </label>
                <select
                  id="edit-distance-unit"
                  value={distanceUnit}
                  onChange={(e) => setDistanceUnit(e.target.value as 'MI' | 'KM')}
                  className="w-full rounded-lg border border-primary/20 bg-third px-3 py-2.5 text-primary focus:border-fourth focus:outline-none focus:ring-1 focus:ring-fourth/30"
                >
                  <option value="MI">Miles (MI)</option>
                  <option value="KM">Kilometers (KM)</option>
                </select>
              </div>
            )}

            {/* Sets section */}
            <div className="mb-4">
              <label className="mb-2 block text-sm font-medium text-primary">Sets</label>

              <div className="space-y-2">
                {sets.map((set, index) => (
                  <EditSetRow
                    key={index}
                    set={set}
                    index={index}
                    weightUnit={weightUnit}
                    onChange={updateSet}
                    onRemove={removeSet}
                    canRemove={sets.length > 1}
                  />
                ))}
              </div>

              {/* Add Set button */}
              <button
                type="button"
                onClick={addSet}
                className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-primary/20 px-3 py-1.5 text-sm font-medium text-fourth transition-colors hover:bg-primary/10 hover:text-primary"
              >
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M12 4v16m8-8H4"
                  />
                </svg>
                Add Set
              </button>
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

// ---- EditSetRow component ----

interface EditSetRowProps {
  set: EditSet
  index: number
  weightUnit: 'LB' | 'KG'
  onChange: (index: number, field: 'reps' | 'weight', value: number) => void
  onRemove: (index: number) => void
  canRemove: boolean
}

function EditSetRow({ set: row, index, weightUnit, onChange, onRemove, canRemove }: EditSetRowProps) {
  return (
    <div className="flex items-center gap-2 rounded-lg border border-primary/10 bg-third/60 px-3 py-2">
      <span className="w-8 shrink-0 text-xs font-medium text-fourth">{index + 1}</span>

      {/* Reps */}
      <div className="flex items-center gap-1 flex-1 min-w-0">
        <input
          type="number"
          min={0}
          value={row.reps || ''}
          onChange={(e) => onChange(index, 'reps', Number(e.target.value))}
          className="w-20 rounded border border-primary/20 bg-third px-2 py-1.5 text-sm text-primary focus:border-fourth focus:outline-none focus:ring-1 focus:ring-fourth/30"
          placeholder="Reps"
        />
        <span className="text-xs text-fourth shrink-0">reps</span>
      </div>

      {/* Weight */}
      <div className="flex items-center gap-1 flex-1 min-w-0">
        <input
          type="number"
          min={0}
          step="any"
          value={row.weight || ''}
          onChange={(e) => onChange(index, 'weight', Number(e.target.value))}
          className="w-24 rounded border border-primary/20 bg-third px-2 py-1.5 text-sm text-primary focus:border-fourth focus:outline-none focus:ring-1 focus:ring-fourth/30"
          placeholder="Weight"
        />
        <span className="text-xs text-fourth shrink-0">{weightUnit}</span>
      </div>

      {/* Remove button */}
      {canRemove && (
        <button
          type="button"
          onClick={() => onRemove(index)}
          className="shrink-0 rounded p-1 text-fourth/40 transition-colors hover:text-red-400"
          aria-label={`Remove set ${index + 1}`}
        >
          <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M6 18L18 6M6 6l12 12"
            />
          </svg>
        </button>
      )}
    </div>
  )
}