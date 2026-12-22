/**
 * Collapsible sidebar that lists all user exercises as clickable items.
 * Desktop: inline at 240px wide, toggled open/closed via hamburger.
 * Mobile (<768px): hidden by default; slides in as overlay with backdrop.
 */

'use client'

import { useExercises } from '@/hooks/useExercises'
import { ExerciseListItem } from './ExerciseListItem'

interface SidebarProps {
  /** ID of the currently active exercise (highlights it in the list). */
  currentId: string
}

export function Sidebar({ currentId }: SidebarProps) {
  const { data: exercises, isLoading } = useExercises()

  if (isLoading) {
    return (
      <div className="flex h-full flex-col gap-3 p-4">
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className="h-12 animate-pulse rounded-lg bg-primary/5" />
        ))}
      </div>
    )
  }

  return (
    <aside className="flex h-full flex-col border-r border-primary/10 bg-third/80">
      <div className="px-4 pt-4 text-sm font-semibold uppercase tracking-wider text-fourth">
        Exercises
      </div>
      <nav className="flex-1 space-y-1 overflow-y-auto p-2">
        {exercises?.length === 0 ? (
          <p className="px-3 py-6 text-center text-sm text-fourth/60">No exercises yet.</p>
        ) : (
          exercises?.map((exercise) => (
            <ExerciseListItem
              key={exercise.id}
              exercise={exercise}
              isActive={exercise.id === currentId}
            />
          ))
        )}
      </nav>
    </aside>
  )
}
