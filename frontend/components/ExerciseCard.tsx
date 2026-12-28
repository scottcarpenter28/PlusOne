/**
 * ExerciseCard — displays an exercise's name, tag badges, and optional
 * MiniChart weight-trend sparkline. The card body links to the exercise
 * detail page at `/exercises/[id]`; optional edit/delete action buttons
 * render as siblings of the link (buttons can't nest inside an anchor).
 */

'use client'

import { useMemo } from 'react'
import Link from 'next/link'
import { MiniChart } from './MiniChart'
import { convertWeight, weightSymbol, isCardioExercise } from '@/lib/utils'

interface ExerciseCardProps {
  id: string
  name: string
  tags?: string[]
  weightHistory?: Array<{ date: string; weight: number | null; weight_unit?: 'LB' | 'KG' }>
  /** Opens the edit-tags modal for this exercise. */
  onEditTags?: () => void
  /** Opens the delete confirmation for this exercise. */
  onDelete?: () => void
}

export function ExerciseCard({ id, name, tags, weightHistory, onEditTags, onDelete }: ExerciseCardProps) {
  const isCardio = isCardioExercise(tags)

  // Read user's weight unit from session (mirrors useUserProfile logic)
  const prefs = useMemo(() => {
    if (typeof window !== 'undefined') {
      const cachedUser = sessionStorage.getItem('plusone-user')
      if (cachedUser) {
        try {
          const parsed = JSON.parse(cachedUser)
          if (parsed?.weight_unit) return { weight_unit: parsed.weight_unit as 'LB' | 'KG' }
        } catch { /* ignore */ }
      }
    }
    return { weight_unit: 'LB' as 'LB' | 'KG' }
  }, [])

  // Compute the latest non-null weight and trend direction for the badge.
  // Only show badge for non-cardio exercises. The backend stores raw values with
  // original unit — we convert to user's preferred unit for display.
  const displayBadge = useMemo(() => {
    if (isCardio) return null

    // Filter to records that have a weight value, keeping original order (newest first).
    // Sort by date descending to find the most recent entry.
    const entries = [...(weightHistory ?? [])].filter((w) => w.weight != null).sort(
      (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime(),
    )

    if (!entries.length) return null

    const latest = entries[0]
    // Second-most-recent entry for trend comparison (entries are sorted desc).
    const prev = entries.length > 1 ? entries[1] : undefined

    const latestUnit: 'LB' | 'KG' = (latest.weight_unit as 'LB' | 'KG') ?? 'LB'
    const convertedLatest = convertWeight(latest.weight!, latestUnit, prefs.weight_unit)
    const convertedPrev = prev && prev.weight != null
      ? convertWeight(prev.weight!, (prev.weight_unit as 'LB' | 'KG') ?? 'LB', prefs.weight_unit)
      : null

    return {
      displayWeight: convertedLatest,
      trendUp: convertedPrev != null && convertedLatest > convertedPrev,
    }
  }, [weightHistory, isCardio, prefs.weight_unit])

  // Pass raw data to MiniChart — it handles conversion internally.
  // Use weightHistory directly (raw LB) rather than converted data.
  const chartData = weightHistory ?? []

  return (
    <div className="group relative rounded-xl border border-primary/10 bg-third p-5 shadow-sm transition-all hover:border-fourth/40 hover:shadow-lg">
      <Link href={`/exercises/${id}`} className="block">
        <div className="mb-3 flex items-start justify-between">
          <h3 className="text-xl font-bold text-primary group-hover:text-fourth transition-colors">
            {name}
          </h3>
          {displayBadge && (
            <span
              className={`ml-2 flex items-center gap-1 rounded-full px-2 py-0.5 text-sm ${displayBadge.trendUp ? 'bg-green-900/40 text-green-400' : 'bg-primary/10 text-fourth'}`}
            >
              {displayBadge.displayWeight.toFixed(0).toLocaleString()}{' '}
              {weightSymbol(prefs.weight_unit)}
              {displayBadge.trendUp && (
                <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M5 15l7-7 7-7"
                  />
                </svg>
              )}
            </span>
          )}
        </div>

        {tags && tags.length > 0 && (
          <div className="mb-3 flex flex-wrap gap-1.5">
            {tags.map((tag) => (
              <span
                key={tag}
                className="rounded-full bg-secondary px-2.5 py-0.5 text-xs font-medium text-primary"
              >
                {tag}
              </span>
            ))}
          </div>
        )}

        <MiniChart data={chartData} tags={tags} strokeColor="#9BA4B5" fillColor="#F1F6F9" height={80} />
      </Link>

      {/* Action buttons — siblings of the link so they can't be swallowed by navigation */}
      {(onEditTags || onDelete) && (
        <div className="absolute bottom-3 right-3 flex gap-1 opacity-0 transition-opacity duration-150 group-hover:opacity-100 focus-within:opacity-100">
          {onEditTags && (
            <button
              type="button"
              onClick={onEditTags}
              aria-label={`Edit tags for ${name}`}
              className="rounded-lg p-1.5 text-fourth transition-colors hover:bg-primary/10 hover:text-primary"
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
              aria-label={`Delete ${name}`}
              className="rounded-lg p-1.5 text-fourth transition-colors hover:bg-red-950/40 hover:text-red-400"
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
        </div>
      )}
    </div>
  )
}
