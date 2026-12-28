/**
 * API client — authenticated fetch helpers for the fitness tracker backend.
 * Uses /api proxy routes (Next.js rewrites) with Bearer JWT header.
 */

import { getAccessToken } from '@/lib/auth'
import type { Exercise, RecordRead, PaginatedRecords, SetInput } from '@/lib/types'

// ---- Request helpers ----

async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const token = getAccessToken()
  const headers: Record<string, string> = {
    ...(init?.headers as Record<string, string> | undefined),
  }

  if (token) headers['Authorization'] = `Bearer ${token}`
  if (!(init?.body instanceof FormData)) headers['Content-Type'] = 'application/json'

  const res = await fetch(path, { ...init, headers })
  if (!res.ok) {
    const text = await res.text().catch(() => '')
    throw new Error(`API error ${res.status}: ${text || res.statusText}`)
  }
  // 204 No Content (e.g. record DELETE) has an empty body — res.json() would throw.
  if (res.status === 204) return undefined as unknown as T
  return res.json() as Promise<T>
}

// ---- Exercises ----

export async function getExercises(): Promise<Exercise[]> {
  return apiFetch<Exercise[]>('/api/exercises')
}

export async function createExercise(name: string, tags: string[]): Promise<Exercise> {
  return apiFetch<Exercise>('/api/exercises', {
    method: 'POST',
    body: JSON.stringify({ name, tags }),
  })
}

export async function updateExercise(id: string, tags: string[]): Promise<Exercise> {
  return apiFetch<Exercise>(`/api/exercises/${id}`, {
    method: 'PATCH',
    body: JSON.stringify({ tags }),
  })
}

export async function deleteExercise(id: string): Promise<{ id: string; deleted_count: number }> {
  return apiFetch<{ id: string; deleted_count: number }>(`/api/exercises/${id}`, {
    method: 'DELETE',
  })
}

// ---- Records ----

export async function getRecords(
  exerciseId: string,
  options?: { limit?: number; offset?: number },
): Promise<PaginatedRecords> {
  const params = new URLSearchParams()
  if (options?.limit) params.set('limit', String(options.limit))
  if (options?.offset) params.set('offset', String(options.offset))
  const query = params.toString()
  return apiFetch<PaginatedRecords>(
    `/api/exercises/${exerciseId}/records${query ? '?' + query : ''}`,
  )
}

export async function createRecord(
  exerciseId: string,
  data: {
    recorded_at: string
    weight_unit_used: 'LB' | 'KG'
    distance_unit_used: 'MI' | 'KM' | null
    sets: SetInput[]
  },
): Promise<RecordRead> {
  return apiFetch<RecordRead>(`/api/exercises/${exerciseId}/records`, {
    method: 'POST',
    body: JSON.stringify({ ...data, exercise_id: exerciseId }),
  })
}

/** Fields accepted by PATCH /api/exercises/{exerciseId}/records/{recordId} (all optional). */
export interface RecordUpdateInput {
  weight_unit_used?: 'LB' | 'KG'
  distance_unit_used?: 'MI' | 'KM' | null
  sets?: SetInput[]
}

export async function updateRecord(
  exerciseId: string,
  recordId: string,
  data: RecordUpdateInput,
): Promise<RecordRead> {
  return apiFetch<RecordRead>(`/api/exercises/${exerciseId}/records/${recordId}`, {
    method: 'PATCH',
    body: JSON.stringify(data),
  })
}

export async function deleteRecord(exerciseId: string, recordId: string): Promise<void> {
  await apiFetch<void>(`/api/exercises/${exerciseId}/records/${recordId}`, {
    method: 'DELETE',
  })
}
