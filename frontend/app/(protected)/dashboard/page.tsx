/**
 * Dashboard — exercise list page with cards grid, "Add Exercise" modal trigger,
 * and per-card edit-tags / delete actions. Wrapped in QueryClientProvider so
 * the edit/delete modals can use React Query mutations.
 */

'use client'

import { useCallback, useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { getAccessToken } from '@/lib/auth'
import { NewExerciseModal } from '@/components/NewExerciseModal'
import { EditTagsModal } from '@/components/EditTagsModal'
import { ConfirmDeleteExerciseModal } from '@/components/ConfirmDeleteExerciseModal'
import { ExerciseCard } from '@/components/ExerciseCard'

interface RecentRecord {
  date: string
  weight: number | null
  weight_unit: 'LB' | 'KG'
}

interface ExerciseItem {
  id: string
  name: string
  tags?: string[]
  created_at: string
  recent_records: RecentRecord[]
}

export default function DashboardPage() {
  // Lazy initializer creates the QueryClient once per mount (no ref access
  // during render — react-hooks/refs forbids that).
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: { staleTime: 5 * 60 * 1000, retry: 1 },
        },
      }),
  )

  return (
    <QueryClientProvider client={queryClient}>
      <DashboardContent />
    </QueryClientProvider>
  )
}

function DashboardContent() {
  const router = useRouter()

  const [exercises, setExercises] = useState<ExerciseItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [modalOpen, setModalOpen] = useState(false)
  const [creationError, setCreationError] = useState<string | null>(null)
  const [editingExercise, setEditingExercise] = useState<ExerciseItem | null>(null)
  const [deletingExercise, setDeletingExercise] = useState<ExerciseItem | null>(null)

  // Re-runnable loader — used for the initial fetch and after mutations succeed.
  const loadExercises = useCallback(() => {
    const token = getAccessToken()
    if (!token) {
      router.push('/login')
      return
    }

    fetch('/api/exercises', {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then(async (res) => {
        if (!res.ok) throw new Error(`Failed to load exercises: ${res.status}`)
        setExercises((await res.json()) as ExerciseItem[])
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : 'Unknown error')
      })
      .finally(() => {
        setLoading(false)
      })
  }, [router])

  useEffect(() => {
    loadExercises()
  }, [loadExercises])

  function handleAddExercise(name: string, tags: string[]) {
    const token = getAccessToken()
    if (!token) return

    fetch('/api/exercises', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ name, tags }),
    })
      .then(async (res) => {
        if (!res.ok) throw new Error('Failed to create exercise')
        const created = await res.json()
        setExercises((prev) => [created, ...prev])
        setModalOpen(false)
      })
      .catch((err) => {
        setCreationError(err instanceof Error ? err.message : 'Unknown error')
        setTimeout(() => setCreationError(null), 4000)
      })
  }

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="space-y-4 text-center">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary/30 border-t-primary mx-auto" />
          <p className="text-fourth">Loading exercises…</p>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="space-y-3 text-center max-w-md px-6">
          <p className="text-red-400 text-lg font-medium">Something went wrong</p>
          <p className="text-fourth/70 text-sm">{error}</p>
        </div>
      </div>
    )
  }

  // Content branch (empty state vs. cards grid) is selected inline so the
  // modals and toast below are never gated behind an early return — a
  // previous fix regressed the empty-state CTA by nesting the modal inside
  // one branch only.
  return (
    <>
      {exercises.length === 0 ? (
        <div className="flex min-h-[60vh] items-center justify-center px-4 sm:px-6">
          <div className="w-full max-w-lg space-y-6 text-center">
            <h1 className="text-4xl font-bold tracking-tight text-primary">Your Exercises</h1>
            <p className="text-lg text-fourth">
              Track your workouts and monitor progress over time. Start by adding your first
              exercise below.
            </p>
            <button
              onClick={() => setModalOpen(true)}
              className="inline-flex items-center gap-2 rounded-lg bg-primary px-6 py-3 font-medium text-third transition-colors hover:bg-fourth"
            >
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 4v16m8-8H4"
                />
              </svg>
              Add Exercise
            </button>
          </div>
        </div>
      ) : (
        <div className="mx-auto max-w-7xl space-y-6 px-4 pt-8 sm:px-6 lg:px-8">
          {/* Header */}
          <div className="flex items-center justify-between border-b border-primary/10 pb-4">
            <h1 className="text-3xl font-bold text-primary">Your Exercises</h1>
            <button
              onClick={() => setModalOpen(true)}
              className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-third transition-colors hover:bg-fourth"
            >
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
              Add Exercise
            </button>
          </div>

          {/* Exercise Cards Grid */}
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {exercises.map((exercise) => (
              <ExerciseCard
                key={exercise.id}
                id={exercise.id}
                name={exercise.name}
                tags={exercise.tags}
                weightHistory={exercise.recent_records}
                onEditTags={() => setEditingExercise(exercise)}
                onDelete={() => setDeletingExercise(exercise)}
              />
            ))}
          </div>
        </div>
      )}

      {/* Creation Error Toast — shown in both empty and populated states */}
      {creationError && (
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="rounded-lg border border-red-500/30 bg-red-950/40 px-4 py-3 text-sm text-red-300">
            {creationError}
          </div>
        </div>
      )}

      {/* New Exercise Modal — renders regardless of content branch so both
          the empty-state CTA and the header CTA open it */}
      {modalOpen && (
        <NewExerciseModal onClose={() => setModalOpen(false)} onSubmit={handleAddExercise} />
      )}

      {/* Edit Tags Modal */}
      {editingExercise && (
        <EditTagsModal
          exerciseId={editingExercise.id}
          tags={editingExercise.tags ?? []}
          onClose={() => setEditingExercise(null)}
          onSuccess={loadExercises}
        />
      )}

      {/* Delete Confirmation Modal */}
      {deletingExercise && (
        <ConfirmDeleteExerciseModal
          exerciseId={deletingExercise.id}
          exerciseName={deletingExercise.name}
          onClose={() => setDeletingExercise(null)}
          onSuccess={loadExercises}
        />
      )}
    </>
  )
}
