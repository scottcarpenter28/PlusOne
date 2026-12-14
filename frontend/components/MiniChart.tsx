/**
 * MiniChart — thin Recharts wrapper for weight-trend sparklines.
 * Renders an area chart (~80px tall) from `{ date, weight }` data points.
 */

"use client";

import { AreaChart, Area, XAxis, YAxis, ResponsiveContainer } from "recharts";

interface MiniChartProps {
  /** Data points sorted chronologically (oldest first). */
  data: { date: string; weight: number }[];
  strokeColor?: string;
  fillColor?: string;
  height?: number;
  paddingY?: number;
}

const DEFAULTS = {
  stroke: "#9BA4B5",
  fill: "#F1F6F9",
  height: 80,
};

export function MiniChart({
  data,
  strokeColor = DEFAULTS.stroke,
  fillColor = DEFAULTS.fill,
  height = DEFAULTS.height,
  paddingY = 4,
}: MiniChartProps) {
  if (!data?.length) {
    return (
      <div
        className="flex items-center justify-center text-sm text-fourth/60"
        style={{ height }}
      >
        No data
      </div>
    );
  }

  return (
    <ResponsiveContainer width="100%" height={height}>
      <AreaChart data={data}>
        <defs>
          <linearGradient id={`mini-gradient-${strokeColor.slice(1)}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor={strokeColor} stopOpacity={0.3} />
            <stop offset="95%" stopColor={strokeColor} stopOpacity={0} />
          </linearGradient>
        </defs>
        <XAxis dataKey="date" hide />
        <YAxis domain={["auto", "auto"]} hide />
        <Area
          type="monotone"
          dataKey="weight"
          stroke={strokeColor}
          fill={`url(#mini-gradient-${strokeColor.slice(1)})`}
          strokeWidth={2}
          dot={false}
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}
