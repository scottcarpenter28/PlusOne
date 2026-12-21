/**
 * Compact list item for the sidebar exercise list.
 */

"use client";

import Link from "next/link";
import type { Exercise } from "@/lib/types";

interface ExerciseListItemProps {
  exercise: Exercise;
  isActive: boolean;
}

export function ExerciseListItem({ exercise, isActive }: ExerciseListItemProps) {
  return (
    <Link
      href={`/exercises/${exercise.id}`}
      className={`group flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-all ${
        isActive
          ? "bg-primary/10 font-medium text-primary"
          : "text-four hover:bg-primary/5 hover:text-primary"
      }`}
    >
      {/* Left accent bar */}
      <span
        className={`h-3 w-0.5 shrink-0 rounded-full transition-all ${
          isActive ? "bg-fourth" : "bg-transparent group-hover:bg-fourth/40"
        }`}
      />

      {/* Name */}
      <span className="truncate font-medium">{exercise.name}</span>

      {/* Tags indicator (show count, not all tags — too much for sidebar) */}
      {exercise.tags.length > 0 && (
        <span className="ml-auto shrink-0 rounded-full bg-secondary/60 px-1.5 py-0.5 text-[10px] font-medium text-primary">
          {exercise.tags[0]}
        </span>
      )}
    </Link>
  );
}
