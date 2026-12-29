/**
 * RecordTable — paginated display of exercise records with set breakdown.
 * Default page size: 10 records, matching the backend default.
 * Optional per-row edit/delete action buttons (enabled via callbacks).
 */

'use client'

import { useState } from 'react'

import { useExerciseRecords } from '@/hooks/useRecords'
import type { RecordRead } from '@/lib/types'
import { convertWeight, weightSymbol, isCardioExercise } from '@/lib/utils'
import { useUserProfile } from '@/hooks/useProfile'

interface RecordTableProps {
  exerciseId: string
  /** Tags of the current exercise (used to detect cardio exercises). */
  tags?: string[]
  /** Opens the edit modal for a record row. */
  onEditRecord?: (record: RecordRead) => void
  /** Opens the delete confirmation for a record row. */
  onDeleteRecord?: (record: RecordRead) => void
}

const PAGE_SIZE = 10

export function RecordTable({ exerciseId, tags, onEditRecord, onDeleteRecord }: RecordTableProps) {
  const [page, setPage] = useState(1)
  const limit = PAGE_SIZE
  const offset = (page - 1) * PAGE_SIZE

  const prefs = useUserProfile()
  const isCardio = isCardioExercise(tags)
  const needsWeightConversion = !isCardio && prefs.weight_unit !== 'LB'

  const { data, isLoading } = useExerciseRecords(exerciseId, { limit, offset })
  const total = data?.total ?? 0
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE))
  const items = data?.items ?? []

  // Ensure page stays in valid range
  if (page > totalPages) setPage(totalPages)

  const hasActions = !!onEditRecord || !!onDeleteRecord
  const gridCols = hasActions ? 'grid-cols-[1fr_1fr_2fr_auto]' : 'grid-cols-3'

  return (
    <div className="rounded-xl border border-primary/10 bg-third/60">
      {/* "Displaying in" label — shown when units were converted */}
      {needsWeightConversion && (
        <div className="border-b border-primary/10 px-4 py-2 sm:px-6">
          <span className="text-xs text-fourth/50">
            Displaying in {weightSymbol(prefs.weight_unit)}
          </span>
        </div>
      )}

      {/* Table header */}
      <div
        className={`grid ${gridCols} gap-4 border-b border-primary/10 px-4 py-3 text-xs font-semibold uppercase tracking-wider text-fourth sm:px-6`}
      >
        <span>Date</span>
        <span>Unit</span>
        <span>Sets</span>
        {hasActions && <span className="text-right">Actions</span>}
      </div>

      {/* Table body */}
      {isLoading ? (
        <div className="space-y-3 px-4 py-6 sm:px-6">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="flex gap-4 animate-pulse">
              <div className="h-4 w-20 rounded bg-primary/10" />
              <div className="h-4 w-12 rounded bg-primary/10" />
              <div className="h-4 flex-1 max-w-xs rounded bg-primary/10" />
            </div>
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="flex h-32 items-center justify-center text-sm text-fourth/50">
          No records yet. Add your first record above.
        </div>
      ) : (
        <div className="divide-y divide-primary/10">
          {items.map((record) => {
            const displayUnit = weightSymbol(prefs.weight_unit)
            const unitsMatch = prefs.weight_unit === record.weight_unit_used
            const convertedSets = converted(record.sets, record.weight_unit_used, prefs.weight_unit)
            return (
              <RecordRow
                key={record.id}
                record={record}
                convertedSets={convertedSets}
                displayUnitSymbol={displayUnit}
                originalWeightUnit={record.weight_unit_used}
                unitsMatch={unitsMatch}
                isCardio={isCardio}
                gridCols={gridCols}
                onEdit={onEditRecord ? () => onEditRecord(record) : undefined}
                onDelete={onDeleteRecord ? () => onDeleteRecord(record) : undefined}
              />
            )
          })}
        </div>
      )}

      {/* Pagination controls */}
      <div className="flex items-center justify-between border-t border-primary/10 px-4 py-3 sm:px-6">
        <span className="text-xs text-fourth/70">
          Showing {items.length > 0 ? offset + 1 : 0}–{Math.min(offset + PAGE_SIZE, total)} of{' '}
          {total} records
        </span>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page <= 1}
            className="rounded-md border border-primary/20 px-3 py-1.5 text-sm font-medium transition-colors disabled:opacity-30 hover:bg-primary/10 disabled:hover:bg-transparent"
          >
            Previous
          </button>
          <span className="text-sm text-fourth">
            Page {page} of {totalPages}
          </span>
          <button
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            disabled={page >= totalPages}
            className="rounded-md border border-primary/20 px-3 py-1.5 text-sm font-medium transition-colors disabled:opacity-30 hover:bg-primary/10 disabled:hover:bg-transparent"
          >
            Next
          </button>
        </div>
      </div>
    </div>
  )
}

// ---- Record Row ----

interface RecordRowProps {
  record: RecordRead
  convertedSets: Array<{ reps: number; weight: number }>
  displayUnitSymbol: string
  originalWeightUnit: 'LB' | 'KG'
  unitsMatch: boolean
  isCardio: boolean
  /** Grid column template shared with the table header. */
  gridCols: string
  /** Opens the edit modal for this record. */
  onEdit?: () => void
  /** Opens the delete confirmation for this record. */
  onDelete?: () => void
}

function RecordRow({
  record,
  convertedSets,
  displayUnitSymbol,
  originalWeightUnit,
  unitsMatch,
  isCardio,
  gridCols,
  onEdit,
  onDelete,
}: RecordRowProps) {
  const formattedDate = new Date(record.recorded_at).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })

  const setsInfo = formatSets(convertedSets, displayUnitSymbol, isCardio)

  return (
    <div className={`grid ${gridCols} gap-4 px-4 py-3 text-sm sm:px-6`}>
      <span className="text-primary font-medium">{formattedDate}</span>
      <span className="flex items-center gap-1 text-fourth">
        {unitsMatch ? (
          <span className="rounded bg-secondary/60 px-1.5 py-0.5 text-xs font-medium">
            {originalWeightUnit}
          </span>
        ) : (
          <>
            <span className="rounded bg-secondary/60 px-1.5 py-0.5 text-xs font-medium">
              {originalWeightUnit}
            </span>
            <span className="text-[10px] text-fourth/40">→ {displayUnitSymbol}</span>
          </>
        )}
        {record.distance_unit_used && (
          <>
            <span className="rounded bg-secondary/40 px-1.5 py-0.5 text-xs font-medium text-fourth/60">
              {record.distance_unit_used}
            </span>
          </>
        )}
      </span>
      <span className="text-primary">{setsInfo}</span>
      {(onEdit || onDelete) && (
        <span className="flex items-center justify-end gap-1">
          {onEdit && (
            <button
              type="button"
              onClick={onEdit}
              aria-label={`Edit record (${formattedDate})`}
              className="rounded-lg p-1 text-fourth transition-colors hover:bg-primary/10 hover:text-primary"
            >
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M15.232 5.232l-1.414-1.414a2 2 0 00-2.828 0L4 10.757V14h4.243l7.99-7.99a2 2 0 000-2.828zM4 14v4a2 2 0 002 2h12a2 2 0 002-2v-4"
                />
              </svg>
            </button>
          )}
          {onDelete && (
            <button
              type="button"
              onClick={onDelete}
              aria-label={`Delete record (${formattedDate})`}
              className="rounded-lg p-1 text-fourth transition-colors hover:bg-red-950/40 hover:text-red-400"
            >
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                />
              </svg>
            </button>
          )}
        </span>
      )}
    </div>
  )
}

// ---- Conversion helper for sets ----

function converted(
  sets: Array<{ reps: number; weight: number }>,
  from: 'LB' | 'KG',
  to: 'LB' | 'KG',
): Array<{ reps: number; weight: number }> {
  if (from === to) return sets
  return sets.map((s) => ({ ...s, weight: convertWeight(s.weight, from, to) }))
}

// ---- Formatting helpers ----

function formatSets(
  sets: Array<{ reps: number; weight: number }>,
  unit: string,
  _isCardio?: boolean,
): string {
  if (sets.length === 0) return 'No sets'

  const allSameWeight = sets.every((s) => s.weight === sets[0].weight)
  const repsAllSame = sets.every((s) => s.reps === sets[0].reps)

  if (allSameWeight && repsAllSame) {
    return `${sets.length} sets × ${sets[0].reps} reps @ ${sets[0].weight} ${unit}`
  }

  if (allSameWeight) {
    const repsList = sets.map((s) => s.reps).join(', ')
    return `${sets.length} sets × ${sets[0].weight} ${unit}: [${repsList}]`
  }

  // Different weights per set
  const setStrs = sets.map((s, i) => `Set ${i + 1}: ${s.reps}×${s.weight}`).join(', ')
  return setStrs
}
