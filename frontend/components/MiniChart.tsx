/**
 * MiniChart — thin Recharts wrapper for weight-trend sparklines.
 * Renders an area chart (~80px tall) from `{ date, weight }` data points.
 * All weights are expected to be raw backend values (LB). This component
 * converts them to the user's preferred unit for display in tooltips and
 * hover states.
 */

'use client'

import { useMemo, useState } from 'react'
import { AreaChart, Area, XAxis, YAxis, ResponsiveContainer, Tooltip } from 'recharts'
import { convertWeight, weightSymbol, isCardioExercise } from '@/lib/utils'
import { useUserProfile } from '@/hooks/useProfile'

interface MiniChartProps {
  /** Raw data points sorted chronologically (oldest first). Weights are in LB. */
  data: { date: string; weight: number | null }[]
  /** Tags of the parent exercise (used to detect cardio exercises). */
  tags?: string[]
  strokeColor?: string
  fillColor?: string
  height?: number
}

const DEFAULTS = {
  stroke: '#9BA4B5',
  fill: '#F1F6F9',
  height: 80,
}

export function MiniChart({
  data,
  tags,
  strokeColor = DEFAULTS.stroke,
  fillColor = DEFAULTS.fill,
  height = DEFAULTS.height,
}: MiniChartProps) {
  const prefs = useUserProfile()
  const isCardio = isCardioExercise(tags)
  const [activeIndex, setActiveIndex] = useState<number | null>(null)

  // Convert raw LB weights to user's preferred unit. Cardiac exercise data is shown as-is
  // since the weight column represents distance metrics there (handled in detail view).
  const chartData = useMemo(() => {
    return data
      .filter((d) => d.weight !== null)
      .map((d) => ({
        ...d,
        weight: isCardio
          ? d.weight!
          : convertWeight(d.weight!, 'LB', prefs.weight_unit),
      }))
  }, [data, isCardio, prefs.weight_unit])

  // Compute the display value for the hovered data point
  const displayValue = useMemo(() => {
    if (activeIndex === null || chartData.length === 0) return null
    const point = chartData[activeIndex]
    if (point.weight === null) return null
    const formatted = Number(point.weight).toFixed(1)
    return isCardio ? formatted : `${formatted} ${weightSymbol(prefs.weight_unit)}`
  }, [activeIndex, chartData, isCardio, prefs.weight_unit])

  const displayDate = useMemo(() => {
    if (activeIndex === null || chartData.length === 0) return ''
    return chartData[activeIndex].date ?? ''
  }, [activeIndex, chartData])

  if (!data?.length) {
    return (
      <div className="flex items-center justify-center text-sm text-fourth/60" style={{ height }}>
        No data
      </div>
    )
  }

  return (
    <ResponsiveContainer width="100%" height={height}>
      <AreaChart data={chartData}>
        <defs>
          <linearGradient id={`mini-gradient-${strokeColor.slice(1)}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor={strokeColor} stopOpacity={0.3} />
            <stop offset="95%" stopColor={strokeColor} stopOpacity={0} />
          </linearGradient>
        </defs>
        <XAxis dataKey="date" hide />
        <YAxis domain={['auto', 'auto']} hide />
        <Tooltip
        isAnimationActive={false}
        content={() => (
          displayDate ? (
            <div className="rounded-lg border border-primary/20 bg-third px-3 py-1.5 shadow-sm">
              <p className="text-xs text-fourth">{displayDate}</p>
              {displayValue && <p className="font-semibold text-primary">{displayValue}</p>}
            </div>
          ) : null
        )}
      />
        <Area
          type="monotone"
          dataKey="weight"
          stroke={strokeColor}
          fill={`url(#mini-gradient-${strokeColor.slice(1)})`}
          strokeWidth={2}
          dot={false}
          activeDot={{ r: 4, fill: '#F1F6F9', stroke: strokeColor, strokeWidth: 2 }}
          onMouseMove={(state: any) => {
            if (state.activeTooltipIndex !== undefined) {
              setActiveIndex(state.activeTooltipIndex)
            }
          }}
          onMouseLeave={() => setActiveIndex(null)}
        />
      </AreaChart>
    </ResponsiveContainer>
  )
}
