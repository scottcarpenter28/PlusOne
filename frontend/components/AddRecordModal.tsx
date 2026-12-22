/**
 * AddRecordModal — form modal for creating a new exercise record.
 * Fields: date, weight unit, distance unit (conditional), dynamic set rows.
 */

'use client'

import { useState, useEffect, useRef, useCallback } from 'react'
import { useRouter } from 'next/navigation'

import { useToast } from './Toast'
import { useCreateRecord } from '@/hooks/useRecords'
import { useUserProfile } from '@/hooks/useProfile'
import type { SetInput } from '@/lib/types'

interface AddRecordModalProps {
  exerciseId: string
  /** Tags on the current exercise (determines if distance unit is shown). */
  tags: string[]
  /** Callback fired when the modal closes. */
  onClose: () => void
}

const CARDIO_TAGS = new Set([
  'cardio',
  'running',
  'cycling',
  'walking',
  'swimming',
  'row',
  'rowing',
  'hiking',
])

interface DefaultSet {
  reps: number
  weight: number
}

export function AddRecordModal({ exerciseId, tags, onClose }: AddRecordModalProps) {
  const router = useRouter()
  const { toast } = useToast()
  const profile = useUserProfile()
  const createMutation = useCreateRecord(exerciseId)

  // Today's date as YYYY-MM-DD
  const today = new Date().toISOString().split('T')[0]

  // Form state
  const [recordedAt, setRecordedAt] = useState(today)
  const [weightUnit, setWeightUnit] = useState<'LB' | 'KG'>(profile.weight_unit)
  const [distanceUnit, setDistanceUnit] = useState<'MI' | 'KM'>(profile.distance_unit)

  // Sets state
  const [sets, setSets] = useState<DefaultSet[]>([{ reps: 0, weight: 0 }])
  const [useSharedWeight, setUseSharedWeight] = useState(false)
  const [sharedWeight, setSharedWeight] = useState(0)

  // Validation errors
  const [errors, setErrors] = useState<string[]>([])

  // Refs for auto-focus
  const titleRef = useRef<HTMLHeadingElement>(null)

  // Focus title on mount
  useEffect(() => {
    titleRef.current?.focus()
  }, [])

  // Handle ESC key to close
  useEffect(() => {
    function handleKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [onClose])

  // Sync shared weight with all set rows when toggle changes
  useEffect(() => {
    if (useSharedWeight) {
      // Propagate current shared weight to all set rows
      setSets((prev) => prev.map((s) => ({ ...s, weight: sharedWeight })))
    } else {
      // Pull first set's weight into shared weight field as the "base" value
      if (sets.length > 0 && sets[0].weight !== undefined) {
        setSharedWeight(sets[0].weight)
      }
    }
  }, [useSharedWeight])

  // Update all set rows when shared weight changes
  useEffect(() => {
    if (useSharedWeight) {
      setSets((prev) => prev.map((s) => ({ ...s, weight: sharedWeight })))
    }
  }, [sharedWeight, useSharedWeight])

  function addSet() {
    setSets((prev) => [...prev, { reps: 0, weight: 0 }])
  }

  function removeSet(index: number) {
    setSets((prev) => prev.filter((_, i) => i !== index))
  }

  function updateSet(index: number, field: 'reps' | 'weight', value: number) {
    setSets((prev) => prev.map((s, i) => (i === index ? { ...s, [field]: value } : s)))
  }

  // Determine if this exercise is cardio-focused (for conditional distance field)
  const isCardio = tags.some((t) => CARDIO_TAGS.has(t.toLowerCase()))

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setErrors([])

    // Validate date
    if (!recordedAt) {
      setErrors(['Please select a date.'])
      return
    }

    // Validate sets — at least one with reps > 0 or weight > 0
    const validSets = sets.filter((s) => s.reps > 0 || s.weight > 0)
    if (validSets.length === 0) {
      setErrors(['At least one set needs a rep count or weight value.'])
      return
    }

    // Validate cardio exercises have distance unit
    if (isCardio && !distanceUnit) {
      setErrors(['Distance unit is required for cardio exercises.'])
      return
    }

    // Build the payload
    const payload: SetInput[] = sets.map((s) => ({
      reps: Math.max(0, s.reps),
      weight: Math.max(0, s.weight),
    }))

    createMutation.mutate(
      {
        recorded_at: `${recordedAt}T12:00:00`, // noon to avoid timezone edge cases
        weight_unit_used: weightUnit,
        distance_unit_used: isCardio ? (distanceUnit as 'MI' | 'KM') : null,
        sets: payload,
      },
      {
        onError: (err) => {
          toast(err.message || 'Failed to create record', 'error')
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
        aria-label="Add new exercise record"
      >
        <div className="w-full max-w-xl rounded-2xl border border-primary/15 bg-secondary shadow-2xl">
          {/* Header */}
          <div className="flex items-center justify-between border-b border-primary/10 px-6 py-4">
            <h2 ref={titleRef} tabIndex={-1} className="text-xl font-bold text-primary">
              Add Record
            </h2>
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
            {/* Date picker */}
            <div className="mb-4">
              <label
                htmlFor="recorded-at"
                className="mb-1.5 block text-sm font-medium text-primary"
              >
                Date *
              </label>
              <input
                id="recorded-at"
                type="date"
                value={recordedAt}
                onChange={(e) => setRecordedAt(e.target.value)}
                required
                className="w-full rounded-lg border border-primary/20 bg-third px-3 py-2.5 text-primary focus:border-fourth focus:outline-none focus:ring-1 focus:ring-fourth/30"
              />
            </div>

            {/* Weight unit */}
            <div className="mb-4">
              <label
                htmlFor="weight-unit"
                className="mb-1.5 block text-sm font-medium text-primary"
              >
                Weight Unit *
              </label>
              <select
                id="weight-unit"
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
                  htmlFor="distance-unit"
                  className="mb-1.5 block text-sm font-medium text-primary"
                >
                  Distance Unit *
                </label>
                <select
                  id="distance-unit"
                  value={distanceUnit}
                  onChange={(e) => setDistanceUnit(e.target.value as 'MI' | 'KM')}
                  className="w-full rounded-lg border border-primary/20 bg-third px-3 py-2.5 text-primary focus:border-fourth focus:outline-none focus:ring-1 focus:ring-fourth/30"
                >
                  <option value="MI">Miles (MI)</option>
                  <option value="KM">Kilometers (KM)</option>
                </select>
              </div>
            )}
            {!isCardio && tags.length > 0 && (
              <p className="mb-4 text-xs text-fourth/60">
                Distance unit is not applicable — this exercise appears to be strength-focused.
              </p>
            )}

            {/* Sets section */}
            <div className="mb-4">
              <label className="mb-2 block text-sm font-medium text-primary">Sets</label>

              {/* Shared weight toggle */}
              {sets.length > 1 && (
                <div className="mb-3 flex items-center gap-3">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={useSharedWeight}
                      onChange={(e) => setUseSharedWeight(e.target.checked)}
                      className="h-4 w-4 rounded border-primary/30 bg-third text-fourth focus:ring-fourth"
                    />
                    <span className="text-sm text-fourth">All sets same weight</span>
                  </label>

                  {useSharedWeight && (
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        min={0}
                        step="any"
                        value={sharedWeight || ''}
                        onChange={(e) => setSharedWeight(Number(e.target.value))}
                        className="w-24 rounded-lg border border-primary/20 bg-third px-3 py-2 text-primary text-sm focus:border-fourth focus:outline-none focus:ring-1 focus:ring-fourth/30"
                        placeholder="Weight"
                      />
                      <span className="text-xs text-fourth">{weightUnit}</span>
                    </div>
                  )}
                </div>
              )}

              {/* Set rows */}
              <div className="space-y-2">
                {sets.map((set, index) => (
                  <SetRow
                    key={index}
                    set={set}
                    index={index}
                    weightUnit={weightUnit}
                    useSharedWeight={useSharedWeight}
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

            {/* Errors */}
            {errors.length > 0 && (
              <div className="mb-4 rounded-lg border border-red-500/30 bg-red-950/40 px-4 py-3 text-sm text-red-300">
                {errors[0]}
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
                disabled={createMutation.isPending}
                className="rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-third transition-colors hover:bg-fourth disabled:opacity-50"
              >
                {createMutation.isPending ? 'Saving…' : 'Save Record'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </>
  )
}

// ---- SetRow component ----

interface SetRowProps {
  set: DefaultSet
  index: number
  weightUnit: 'LB' | 'KG'
  useSharedWeight: boolean
  onChange: (index: number, field: 'reps' | 'weight', value: number) => void
  onRemove: (index: number) => void
  canRemove: boolean
}

function SetRow({
  set: row,
  index,
  weightUnit,
  useSharedWeight,
  onChange,
  onRemove,
  canRemove,
}: SetRowProps) {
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

      {/* Weight (disabled when using shared weight) */}
      {useSharedWeight ? (
        <span className="shrink-0 text-xs text-fourth/50 italic">shared</span>
      ) : (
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
      )}

      {/* Remove button */}
      {canRemove && (
        <button
          type="button"
          onClick={() => onRemove(index)}
          className="shrink-0 rounded p-1 text-fourth/40 transition-colors hover:text-red-400"
          title={`Remove set ${index + 1}`}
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
