/**
 * Exercise Detail Page — /exercises/[id] (within protected route group).
 * Layout: collapsible sidebar (left) + main content (right).
 * Main content: page title bar, progress chart, record table.
 */

'use client'

import { use, useState } from 'react'
import Link from 'next/link'

import { Sidebar } from '@/components/Sidebar'
import { ProgressChart } from '@/components/ProgressChart'
import { RecordTable } from '@/components/RecordTable'
import { AddRecordModal } from '@/components/AddRecordModal'
import { EditRecordModal } from '@/components/EditRecordModal'
import { ConfirmDeleteRecordModal } from '@/components/ConfirmDeleteRecordModal'
import { useExercises } from '@/hooks/useExercises'
import type { Exercise, RecordRead } from '@/lib/types'
import { ExerciseProviders } from './providers'

interface PageProps {
  params: Promise<{ id: string }>
}

export default function ExerciseDetailPage({ params }: PageProps) {
  const resolvedParams = use(params)
  const exerciseId = resolvedParams.id

  return (
    <ExerciseProviders>
      <InnerPage exerciseId={exerciseId} />
    </ExerciseProviders>
  )
}

function InnerPage({ exerciseId }: { exerciseId: string }) {
  const { data: exercises, isLoading } = useExercises()

  // Find the current exercise from the sidebar data
  const exercise = exercises?.find((e) => e.id === exerciseId)

  // Sidebar state — desktop: inline toggle, mobile: overlay toggle
  const [sidebarOpen, setSidebarOpen] = useState(true)

  // Modal state
  const [modalOpen, setModalOpen] = useState(false)
  const [editingRecord, setEditingRecord] = useState<RecordRead | null>(null)
  const [deletingRecord, setDeletingRecord] = useState<RecordRead | null>(null)

  return (
    <div className="flex h-[calc(100vh-3.5rem)] overflow-hidden">
      {/* Desktop sidebar */}
      <aside
        className={`hidden shrink-0 border-r border-primary/10 bg-third transition-[width] duration-300 ease ${
          sidebarOpen ? 'w-60' : 'w-0'
        } lg:block`}
      >
        {sidebarOpen && <Sidebar currentId={exerciseId} />}
      </aside>

      {/* Mobile backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-30 bg-third/60 backdrop-blur-sm lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Mobile sidebar overlay */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-60 transform transition-transform duration-300 ease bg-third lg:hidden ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <Sidebar currentId={exerciseId} />
      </aside>

      {/* Main content area */}
      <main className="flex flex-1 flex-col overflow-y-auto">
        {/* Page title bar with sidebar toggle + exercise name + Add Record */}
        <div className="flex items-center gap-3 border-b border-primary/10 bg-third px-4 py-3 sm:px-6">
          {/* Hamburger toggle (desktop) */}
          <button
            onClick={() => setSidebarOpen((v) => !v)}
            className="hidden shrink-0 rounded-lg p-2 text-fourth transition-colors hover:bg-primary/10 hover:text-primary lg:flex"
            title={sidebarOpen ? 'Collapse sidebar' : 'Expand sidebar'}
          >
            {sidebarOpen ? (
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M11 19l-7-7 7-7m8 14l-7-7 7-7"
                />
              </svg>
            ) : (
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M13 5l7 7-7 7M5 5l7 7-7 7"
                />
              </svg>
            )}
          </button>

          {/* Mobile hamburger */}
          <button
            onClick={() => setSidebarOpen(true)}
            className="shrink-0 rounded-lg p-2 text-fourth transition-colors hover:bg-primary/10 hover:text-primary lg:hidden"
            title="Open sidebar"
          >
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>

          {/* Exercise name */}
          {isLoading ? (
            <div className="h-7 w-40 animate-pulse rounded bg-primary/10" />
          ) : exercise ? (
            <h1 className="text-xl font-bold text-primary sm:text-2xl">{exercise.name}</h1>
          ) : (
            <div className="flex items-center gap-3">
              <p className="text-lg text-fourth/60">Exercise not found</p>
              <Link href="/dashboard" className="text-sm text-fourth underline hover:text-primary">
                Back to Exercises
              </Link>
            </div>
          )}

          {/* Spacer + Add Record button */}
          {exercise && (
            <div className="ml-auto flex items-center gap-2">
              <button
                onClick={() => setModalOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-2 text-sm font-medium text-third transition-colors hover:bg-fourth"
              >
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
                <span className="hidden sm:inline">Add Record</span>
                <span className="sm:hidden">Record</span>
              </button>
            </div>
          )}
        </div>

        {/* Content area */}
        <div className="flex-1 space-y-6 px-4 py-6 sm:px-6 lg:px-8">
          {/* Progress Chart */}
          {exercise && <ProgressChart exerciseId={exercise.id} tags={exercise.tags} />}

          {/* Record Table */}
          {exercise && (
            <RecordTable
              exerciseId={exercise.id}
              tags={exercise.tags}
              onEditRecord={(record) => setEditingRecord(record)}
              onDeleteRecord={(record) => setDeletingRecord(record)}
            />
          )}

          {/* Create new exercise CTA if current exercise not found */}
          {!exercise && !isLoading && (
            <div className="flex flex-col items-center gap-4 rounded-xl border border-primary/10 bg-third/60 p-8 text-center">
              <p className="text-lg text-fourth">This exercise doesn't exist.</p>
              <Link
                href="/dashboard"
                className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-third transition-colors hover:bg-fourth"
              >
                Back to Dashboard
              </Link>
            </div>
          )}
        </div>
      </main>

      {/* Add Record Modal */}
      {modalOpen && exercise && (
        <AddRecordModal
          exerciseId={exercise.id}
          tags={exercise.tags}
          onClose={() => setModalOpen(false)}
        />
      )}

      {/* Edit Record Modal */}
      {editingRecord && exercise && (
        <EditRecordModal
          exerciseId={exercise.id}
          record={editingRecord}
          tags={exercise.tags}
          onClose={() => setEditingRecord(null)}
        />
      )}

      {/* Delete Record Confirmation Modal */}
      {deletingRecord && (
        <ConfirmDeleteRecordModal
          exerciseId={deletingRecord.exercise_id}
          record={deletingRecord}
          onClose={() => setDeletingRecord(null)}
        />
      )}
    </div>
  )
}
