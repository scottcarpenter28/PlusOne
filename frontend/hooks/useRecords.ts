/**
 * React Query hooks for exercise records (fetch + create + update + delete).
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { getRecords as apiGetRecords } from '@/lib/api-client'
import { createRecord as apiCreateRecord } from '@/lib/api-client'
import { updateRecord as apiUpdateRecord } from '@/lib/api-client'
import { deleteRecord as apiDeleteRecord } from '@/lib/api-client'
import type { RecordUpdateInput } from '@/lib/api-client'
import type { ChartDatum, RecordRead } from '@/lib/types'

// ---- Fetch records (paginated) ----

interface RecordsOptions {
  limit?: number
  offset?: number
}

export function useExerciseRecords(exerciseId: string, options?: RecordsOptions) {
  return useQuery({
    queryKey: ['records', exerciseId, options?.limit, options?.offset],
    queryFn: () => apiGetRecords(exerciseId, options),
    enabled: !!exerciseId,
  })
}

export function useExerciseRecordsUnlimited(exerciseId: string) {
  return useQuery({
    queryKey: ['records', exerciseId, 'chart'],
    queryFn: () => apiGetRecords(exerciseId, { limit: 100 }),
    enabled: !!exerciseId,
  })
}

// ---- Transform records to chart data shape ----

export function transformToChartDatum(records: RecordRead[]): ChartDatum[] {
  return records
    .map((r) => ({
      date: new Date(r.recorded_at).toISOString().split('T')[0],
      weight: r.sets.length > 0 ? Math.max(...r.sets.map((s) => s.weight)) : null,
      reps: r.sets.length > 0 ? Math.min(...r.sets.map((s) => s.reps)) : null,
      weight_unit: r.weight_unit_used,
    }))
    .sort((a, b) => (a.date > b.date ? 1 : -1))
}

// ---- Create record mutation ----

export function useCreateRecord(exerciseId: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: {
      recorded_at: string
      weight_unit_used: 'LB' | 'KG'
      distance_unit_used: 'MI' | 'KM' | null
      sets: Array<{ reps: number; weight: number }>
    }) => apiCreateRecord(exerciseId, data),
    onSuccess: () => {
      // Invalidate both chart and table queries for this exercise
      queryClient.invalidateQueries({ queryKey: ['records', exerciseId] })
      // Also invalidate the exercises list (record counts change)
      queryClient.invalidateQueries({ queryKey: ['exercises'] })
    },
  })
}

// ---- Update record mutation ----

export function useUpdateRecord(exerciseId: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ recordId, data }: { recordId: string; data: RecordUpdateInput }) =>
      apiUpdateRecord(exerciseId, recordId, data),
    onSuccess: () => {
      // Invalidate both chart and table queries for this exercise
      queryClient.invalidateQueries({ queryKey: ['records', exerciseId] })
      // Also invalidate the exercises list (record data feeds card badges)
      queryClient.invalidateQueries({ queryKey: ['exercises'] })
    },
  })
}

// ---- Delete record mutation ----

export function useDeleteRecord(exerciseId: string) {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (recordId: string) => apiDeleteRecord(exerciseId, recordId),
    onSuccess: () => {
      // Invalidate both chart and table queries for this exercise
      queryClient.invalidateQueries({ queryKey: ['records', exerciseId] })
      // Also invalidate the exercises list (record counts change)
      queryClient.invalidateQueries({ queryKey: ['exercises'] })
    },
  })
}

// ---- Chart toggle state ----

export type MetricToggle = 'weight' | 'reps'
