/**
 * ExerciseCard — displays an exercise's name, tag badges, and optional
 * MiniChart weight-trend sparkline. Renders as a clickable card linking
 * to the exercise detail page at `/exercises/[id]`.
 */

'use client'

import Link from 'next/link'
import { MiniChart } from './MiniChart'

interface ExerciseCardProps {
  id: string
  name: string
  tags?: string[]
  weightHistory?: { date: string; weight: number }[]
}

export function ExerciseCard({ id, name, tags, weightHistory }: ExerciseCardProps) {
  const latestWeight = weightHistory?.length
    ? weightHistory[weightHistory.length - 1].weight
    : undefined
  const trendUp =
    weightHistory && weightHistory.length >= 2
      ? weightHistory[weightHistory.length - 1].weight >
        weightHistory[weightHistory.length - 2].weight
      : false

  return (
    <Link
      href={`/exercises/${id}`}
      className="group block rounded-xl border border-primary/10 bg-third p-5 shadow-sm transition-all hover:border-fourth/40 hover:shadow-lg"
    >
      <div className="mb-3 flex items-start justify-between">
        <h3 className="text-xl font-bold text-primary group-hover:text-fourth transition-colors">
          {name}
        </h3>
        {latestWeight != null && (
          <span
            className={`ml-2 flex items-center gap-1 rounded-full px-2 py-0.5 text-sm ${trendUp ? 'bg-green-900/40 text-green-400' : 'bg-primary/10 text-fourth'}`}
          >
            {latestWeight.toLocaleString()}
            {trendUp && (
              <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M5 15l7-7 7 7"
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

      {weightHistory && weightHistory.length > 1 ? (
        <MiniChart data={weightHistory} strokeColor="#9BA4B5" fillColor="#F1F6F9" height={80} />
      ) : (
        <MiniChart data={[]} strokeColor="#9BA4B5" height={80} />
      )}
    </Link>
  )
}
