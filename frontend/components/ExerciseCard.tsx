/**
 * ExerciseCard — displays an exercise's name, tag badges, and optional
 * MiniChart weight-trend sparkline. Renders as a clickable card linking
 * to the exercise detail page at `/exercises/[id]`.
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
  weightHistory?: { date: string; weight: number | null }[]
}

export function ExerciseCard({ id, name, tags, weightHistory }: ExerciseCardProps) {
  const isCardio = isCardioExercise(tags)

  // Read user's weight unit from session (mirrors useUserProfile logic)
  const prefs = useMemo(() => {
    if (typeof window !== 'undefined') {
      const cachedUser = sessionStorage.getItem('fitness-tracker-user')
      if (cachedUser) {
        try {
          const parsed = JSON.parse(cachedUser)
          if (parsed?.weight_unit) return { weight_unit: parsed.weight_unit as 'LB' | 'KG' }
        } catch { /* ignore */ }
      }
    }
    return { weight_unit: 'LB' as 'LB' | 'KG' }
  }, [])

  // Convert raw weights (stored in LB by the backend) to the user's preferred unit.
  // Only compute the badge for non-cardio exercises.
  const displayBadge = useMemo(() => {
    if (isCardio) return null
    const entries = weightHistory
      ?.filter((w) => w.weight != null) as Array<{ date: string; weight: number }> | undefined
    if (!entries?.length) return null

    const latest = entries[entries.length - 1]
    // Find the second-to-last non-null entry for trend comparison
    const prev = [...entries].reverse().find((e, i) => {
      if (i === 0 || e.date === latest.date) return false
      return true
    })

    const convertedLatest = convertWeight(latest.weight, 'LB', prefs.weight_unit)
    const convertedPrev = prev ? convertWeight(prev.weight, 'LB', prefs.weight_unit) : null

    return {
      displayWeight: convertedLatest,
      trendUp:
        convertedPrev != null && convertedLatest > convertedPrev
          ? true
          : false,
    }
  }, [weightHistory, isCardio, prefs.weight_unit])

  // Pass raw data to MiniChart — it handles conversion internally.
  // Use weightHistory directly (raw LB) rather than converted data.
  const chartData = weightHistory ?? []

  return (
    <Link
      href={`/exercises/${id}`}
      className="group block rounded-xl border border-primary/10 bg-third p-5 shadow-sm transition-all hover:border-fourth/40 hover:shadow-lg"
    >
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
  )
}
