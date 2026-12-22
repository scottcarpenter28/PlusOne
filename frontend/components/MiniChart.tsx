/**
 * MiniChart — thin Recharts wrapper for weight-trend sparklines.
 * Renders an area chart (~80px tall) from `{ date, weight, weight_unit }` data points.
 * Converts weights to the user's preferred unit and shows a dynamic tooltip with
 * the hovered point's formatted value (e.g. "185.0 lbs").
 */

'use client'

import { useMemo } from 'react'
import { AreaChart, Area, XAxis, YAxis, ResponsiveContainer, Tooltip } from 'recharts'
import { convertWeight, weightSymbol, isCardioExercise } from '@/lib/utils'
import { useUserProfile } from '@/hooks/useProfile'

interface MiniChartProps {
  /** Raw data points with original unit. May be in any order — component sorts ascending. */
  data: { date: string; weight: number | null; weight_unit?: 'LB' | 'KG' }[]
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

  // Get the original weight unit for proper conversion (use first record).
  const dataUnit: 'LB' | 'KG' = (data[0]?.weight_unit as 'LB' | 'KG') ?? 'LB'

  // Sort ascending by date (chronological left-to-right), convert to user's preferred unit.
  const chartData = useMemo(() => {
    if (!data?.length) return []
    return [...data]
      .sort((a, b) => a.date.localeCompare(b.date))
      .filter((d) => d.weight != null)
      .map((d) => ({
        date: d.date,
        weight: isCardio
          ? d.weight!
          : convertWeight(d.weight!, dataUnit, prefs.weight_unit),
      }))
  }, [data, isCardio, dataUnit, prefs.weight_unit])

  if (!data?.length) {
    return (
      <div className="flex items-center justify-center text-sm text-fourth/60" style={{ height }}>
        No data
      </div>
    )
  }

  // Format tooltip label (date string → human readable)
  const formatLabel = (label: any): string => `Date: ${String(label ?? '')}`

  // Format tooltip value — uses outer closure variables (prefs, isCardio) so it reflects current state
  const formatValue = (value: number | undefined): [string, string] => {
    if (value == null) return ['', '']
    if (isCardio) return [`${value.toFixed(1)} km`, '']
    return [`${value.toFixed(1)} ${weightSymbol(prefs.weight_unit as 'LB' | 'KG')}`, '']
  }

  return (
    <ResponsiveContainer width="100%" height={height}>
      <AreaChart data={chartData}>
        <defs>
          <linearGradient
            id={`mini-gradient-${strokeColor.slice(1)}`}
            x1="0"
            y1="0"
            x2="0"
            y2="1"
          >
            <stop offset="5%" stopColor={strokeColor} stopOpacity={0.3} />
            <stop offset="95%" stopColor={strokeColor} stopOpacity={0} />
          </linearGradient>
        </defs>
        <XAxis dataKey="date" hide />
        <YAxis domain={['auto', 'auto']} hide />
        <Tooltip
          contentStyle={{
            backgroundColor: '#212A3E',
            border: '1px solid #39486750',
            borderRadius: 8,
            fontSize: 13,
          }}
          labelFormatter={formatLabel as any}
          formatter={formatValue as any}
        />
        <Area
          type="monotone"
          dataKey="weight"
          stroke={strokeColor}
          fill={`url(#mini-gradient-${strokeColor.slice(1)})`}
          strokeWidth={2}
          dot={false}
          activeDot={{ r: 4, fill: '#F1F6F9', stroke: strokeColor, strokeWidth: 2 }}
        />
      </AreaChart>
    </ResponsiveContainer>
  )
}
