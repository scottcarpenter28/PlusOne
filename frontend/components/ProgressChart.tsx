/**
 * ProgressChart — single-axis Recharts line chart with toggle between
 * weight and reps display. Each series can also be independently hidden.
 */

'use client'

import { useMemo, useState } from 'react'
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  ResponsiveContainer,
  Tooltip,
  ReferenceLine,
} from 'recharts'

import { useExerciseRecordsUnlimited, transformToChartDatum } from '@/hooks/useRecords'
import type { MetricToggle } from '@/hooks/useRecords'
import type { RecordRead } from '@/lib/types'
import { convertWeight, weightSymbol, isCardioExercise } from '@/lib/utils'
import { useUserProfile } from '@/hooks/useProfile'

const COLORS = {
  weight: '#9BA4B5', // --fourth
  reps: '#6EE7B7', // green accent
}

interface ProgressChartProps {
  exerciseId: string
  /** Tags of the current exercise (used to detect cardio exercises). */
  tags?: string[]
}

export function ProgressChart({ exerciseId, tags }: ProgressChartProps) {
  const { data, isLoading } = useExerciseRecordsUnlimited(exerciseId)
  const prefs = useUserProfile()

  // Detect if the user's preferred unit differs from what records were entered in
  const isCardio = isCardioExercise(tags)
  // Active metric toggle (weight or reps)
  const [activeMetric, setActiveMetric] = useState<MetricToggle>('weight')
  // Visibility of each series independently
  const [showWeight, setShowWeight] = useState(true)
  const [showReps, setShowReps] = useState(true)

  const isEmpty = !data?.items.length

  // Check if any record was stored in a different unit than user prefers
  const hasMixedUnits = data?.items.some((r) => r.weight_unit_used !== prefs.weight_unit)

  // Convert each datum from its original weight unit to user preference
  // (no-op when units already match, so zero cost)
  type Datum = { date: string; weight: number | null; reps: number | null }
  const chartData = useMemo<Datum[]>(() => {
    if (!data) return []
    const transformed = transformToChartDatum(data.items)
    return transformed.map((d) => ({
      ...d,
      weight:
        d.weight !== null && !isCardio
          ? convertWeight(d.weight, d.weight_unit, prefs.weight_unit)
          : d.weight,
    }))
  }, [data, isCardio, prefs.weight_unit])

  // Determine which series to show based on active metric + visibility
  const shouldShowWeight = activeMetric === 'weight' && showWeight
  const shouldShowReps = activeMetric === 'reps' && showReps
  const hasVisibleSeries = shouldShowWeight || shouldShowReps

  // Determine active color for the chart
  const activeColor = activeMetric === 'weight' ? COLORS.weight : COLORS.reps

  return (
    <div className="rounded-xl border border-primary/10 bg-third/60 p-4">
      {/* Metric toggle + visibility controls */}
      <div className="mb-3 flex items-center gap-2">
        <button
          onClick={() => setActiveMetric('weight')}
          className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
            activeMetric === 'weight'
              ? 'bg-fourth/10 text-primary'
              : 'text-fourth/60 hover:bg-primary/5 hover:text-four'
          }`}
        >
          <span
            className="h-2 w-2 rounded-full"
            style={{
              backgroundColor: shouldShowWeight ? COLORS.weight : 'transparent',
              border: '1px solid #9BA4B5',
            }}
          />
          Weight
        </button>
        <button
          onClick={() => setActiveMetric('reps')}
          className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
            activeMetric === 'reps'
              ? 'bg-fourth/10 text-primary'
              : 'text-fourth/60 hover:bg-primary/5 hover:text-four'
          }`}
        >
          <span
            className="h-2 w-2 rounded-full"
            style={{
              backgroundColor: shouldShowReps ? COLORS.reps : 'transparent',
              border: '1px solid #6EE7B7',
            }}
          />
          Reps
        </button>

        <div className="ml-auto flex items-center gap-1">
          {/* Hide/show weight toggle */}
          <button
            onClick={() => setShowWeight((v) => !v)}
            className={`rounded p-1 transition-colors ${showWeight ? 'text-fourth hover:text-primary' : 'text-fourth/30'}`}
            title={showWeight ? 'Hide weight' : 'Show weight'}
          >
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              {showWeight ? (
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={1.5}
                  d="M3.98 8.223A10.477 10.477 0 001.934 12C3.226 16.338 7.243 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.45 10.45 0 0112 4.5c4.756 0 8.773 3.162 10.065 7.498a10.523 10.523 0 01-4.293 5.774M6.228 6.228L3 3m3.228 3.228l3.65 3.65m7.894 7.894L21 21m-3.228-3.228l-3.65-3.65m0 0a3 3 0 10-4.243-4.243m4.242 4.242L9.75 9.75"
                />
              ) : (
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={1.5}
                  d="M2.049 2.049a1.5 1.5 0 012.122 0l14.798 14.798a1.5 1.5 0 01-2.122 2.122L2.049 2.049z"
                />
              )}
            </svg>
          </button>

          {/* Hide/show reps toggle */}
          <button
            onClick={() => setShowReps((v) => !v)}
            className={`rounded p-1 transition-colors ${showReps ? 'text-fourth hover:text-primary' : 'text-fourth/30'}`}
            title={showReps ? 'Hide reps' : 'Show reps'}
          >
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              {showReps ? (
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={1.5}
                  d="M3.98 8.223A10.477 10.477 0 001.934 12C3.226 16.338 7.243 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.45 10.45 0 0112 4.5c4.756 0 8.773 3.162 10.065 7.498a10.523 10.523 0 01-4.293 5.774M6.228 6.228L3 3m3.228 3.228l3.65 3.65m7.894 7.894L21 21m-3.228-3.228l-3.65-3.65m0 0a3 3 0 10-4.243-4.243m4.242 4.242L9.75 9.75"
                />
              ) : (
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={1.5}
                  d="M2.049 2.049a1.5 1.5 0 012.122 0l14.798 14.798a1.5 1.5 0 01-2.122 2.122L2.049 2.049z"
                />
              )}
            </svg>
          </button>
        </div>
      </div>

      {/* "Displaying in" label — shown when units were converted */}
      {hasMixedUnits && !isCardio && (
        <p className="mb-2 text-xs text-fourth/50">
          Displaying in {weightSymbol(prefs.weight_unit)}
        </p>
      )}

      {/* Chart */}
      <div className="h-[300px] w-full">
        {isEmpty || !hasVisibleSeries ? (
          <div className="flex h-full items-center justify-center text-sm text-fourth/50">
            No data available
          </div>
        ) : isLoading ? (
          <div className="flex h-full items-center justify-center">
            <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary/30 border-t-primary" />
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData} margin={{ top: 16, right: 16, bottom: 8, left: 8 }}>
              <defs>
                <linearGradient id={`weight-gradient`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={COLORS.weight} stopOpacity={0.3} />
                  <stop offset="95%" stopColor={COLORS.weight} stopOpacity={0} />
                </linearGradient>
                <linearGradient id={`reps-gradient`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={COLORS.reps} stopOpacity={0.3} />
                  <stop offset="95%" stopColor={COLORS.reps} stopOpacity={0} />
                </linearGradient>
              </defs>

              <XAxis
                dataKey="date"
                tick={{ fontSize: 12, fill: '#9BA4B5' }}
                tickFormatter={formatDateShort}
                stroke="transparent"
                axisLine={{ stroke: '#39486730' }}
              />
              <YAxis
                domain={['auto', 'auto']}
                tick={{ fontSize: 12, fill: '#9BA4B5' }}
                axisLine={{ stroke: '#39486730' }}
                tickFormatter={(v: number) => {
                  if (activeMetric === 'reps') return v.toLocaleString()
                  const sym = weightSymbol(prefs.weight_unit)
                  return `${v.toLocaleString(undefined, { minimumFractionDigits: 1, maximumFractionDigits: 1 })} ${sym}`
                }}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#212A3E',
                  border: '1px solid #39486750',
                  borderRadius: 8,
                  fontSize: 13,
                }}
                labelFormatter={(label) => `Date: ${label}`}
              />

              {shouldShowWeight && (
                <Line
                  type="monotone"
                  dataKey="weight"
                  stroke={COLORS.weight}
                  strokeWidth={2}
                  dot={false}
                  activeDot={{ r: 4, fill: COLORS.weight }}
                  fill={`url(#weight-gradient)`}
                  animationDuration={500}
                />
              )}
              {shouldShowReps && (
                <Line
                  type="monotone"
                  dataKey="reps"
                  stroke={COLORS.reps}
                  strokeWidth={2}
                  dot={false}
                  activeDot={{ r: 4, fill: COLORS.reps }}
                  fill={`url(#reps-gradient)`}
                  animationDuration={500}
                />
              )}
            </LineChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  )
}

// ---- Helpers ----

function formatDateShort(date: string): string {
  const d = new Date(date + 'T00:00:00')
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}
