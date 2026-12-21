/**
 * RecordTable — paginated display of exercise records with set breakdown.
 * Default page size: 10 records, matching the backend default.
 */

"use client";

import { useState, useMemo } from "react";

import { useExerciseRecords } from "@/hooks/useRecords";
import type { RecordRead } from "@/lib/types";

interface RecordTableProps {
  exerciseId: string;
}

const PAGE_SIZE = 10;

export function RecordTable({ exerciseId }: RecordTableProps) {
  const [page, setPage] = useState(1);
  const limit = PAGE_SIZE;
  const offset = (page - 1) * PAGE_SIZE;

  const { data, isLoading } = useExerciseRecords(exerciseId, { limit, offset });
  const total = data?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const items = data?.items ?? [];

  // Ensure page stays in valid range
  if (page > totalPages) setPage(totalPages);

  return (
    <div className="rounded-xl border border-primary/10 bg-third/60">
      {/* Table header */}
      <div className="grid grid-cols-3 gap-4 border-b border-primary/10 px-4 py-3 text-xs font-semibold uppercase tracking-wider text-fourth sm:px-6">
        <span>Date</span>
        <span>Unit</span>
        <span>Sets</span>
      </div>

      {/* Table body */}
      {isLoading ? (
        <div className="space-y-3 px-4 py-6 sm:px-6">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="flex gap-4 animate-pulse">
              <div className="h-4 w-20 rounded bg-primary/10" />
              <div className="h-4 w-12 rounded bg-primary/10" />
              <div className="h-4 flex-1 max-w-xs rounded bg-primary/10" />
            </div>
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="flex h-32 items-center justify-center text-sm text-fourth/50">
          No records yet. Add your first record above.
        </div>
      ) : (
        <div className="divide-y divide-primary/10">
          {items.map((record) => (
            <RecordRow key={record.id} record={record} />
          ))}
        </div>
      )}

      {/* Pagination controls */}
      <div className="flex items-center justify-between border-t border-primary/10 px-4 py-3 sm:px-6">
        <span className="text-xs text-fourth/70">
          Showing {items.length > 0 ? offset + 1 : 0}–{Math.min(offset + PAGE_SIZE, total)} of {total} records
        </span>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page <= 1}
            className="rounded-md border border-primary/20 px-3 py-1.5 text-sm font-medium transition-colors disabled:opacity-30 hover:bg-primary/10 disabled:hover:bg-transparent"
          >
            Previous
          </button>
          <span className="text-sm text-fourth">
            Page {page} of {totalPages}
          </span>
          <button
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            disabled={page >= totalPages}
            className="rounded-md border border-primary/20 px-3 py-1.5 text-sm font-medium transition-colors disabled:opacity-30 hover:bg-primary/10 disabled:hover:bg-transparent"
          >
            Next
          </button>
        </div>
      </div>
    </div>
  );
}

// ---- Record Row ----

interface RecordRowProps {
  record: RecordRead;
}

function RecordRow({ record }: RecordRowProps) {
  const formattedDate = new Date(record.recorded_at + "T00:00:00").toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });

  const unitSymbol = record.weight_unit_used === "LB" ? "lbs" : "kg";
  const setsInfo = formatSets(record.sets, unitSymbol);

  return (
    <div className="grid grid-cols-3 gap-4 px-4 py-3 text-sm sm:px-6">
      <span className="text-primary font-medium">{formattedDate}</span>
      <span className="flex items-center gap-1 text-fourth">
        <span className="rounded bg-secondary/60 px-1.5 py-0.5 text-xs font-medium">{record.weight_unit_used}</span>
        {record.distance_unit_used && (
          <span className="rounded bg-secondary/40 px-1.5 py-0.5 text-xs font-medium text-fourth/60">
            {record.distance_unit_used}
          </span>
        )}
      </span>
      <span className="text-primary">{setsInfo}</span>
    </div>
  );
}

// ---- Formatting helpers ----

function formatSets(sets: Array<{ reps: number; weight: number }>, unit: string): string {
  if (sets.length === 0) return "No sets";

  const allSameWeight = sets.every((s) => s.weight === sets[0].weight);
  const repsAllSame = sets.every((s) => s.reps === sets[0].reps);

  if (allSameWeight && repsAllSame) {
    return `${sets.length} sets × ${sets[0].reps} reps @ ${sets[0].weight} ${unit}`;
  }

  if (allSameWeight) {
    const repsList = sets.map((s) => s.reps).join(", ");
    return `${sets.length} sets × ${sets[0].weight} ${unit}: [${repsList}]`;
  }

  // Different weights per set
  const setStrs = sets.map((s, i) => `Set ${i + 1}: ${s.reps}×${s.weight}`).join(", ");
  return setStrs;
}
