/**
 * React Query hooks for exercises (list + create + update + delete).
 */

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  getExercises,
  createExercise as apiCreateExercise,
  updateExercise as apiUpdateExercise,
  deleteExercise as apiDeleteExercise,
} from '@/lib/api-client'
import type { Exercise } from '@/lib/types'

export function useExercises() {
  return useQuery({
    queryKey: ['exercises'],
    queryFn: getExercises,
  })
}

export function useCreateExercise() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ name, tags }: { name: string; tags: string[] }) => apiCreateExercise(name, tags),
    onSuccess: () => {
      // Refetch exercises list so sidebar / dashboard stay fresh
      queryClient.invalidateQueries({ queryKey: ['exercises'] })
    },
  })
}

export function useUpdateExercise() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ id, tags }: { id: string; tags: string[] }) => apiUpdateExercise(id, tags),
    onSuccess: () => {
      // Refetch exercises list so dashboard cards show the new tags
      queryClient.invalidateQueries({ queryKey: ['exercises'] })
    },
  })
}

export function useDeleteExercise() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (id: string) => apiDeleteExercise(id),
    onSuccess: () => {
      // Refetch exercises list so the deleted card disappears
      queryClient.invalidateQueries({ queryKey: ['exercises'] })
    },
  })
}
