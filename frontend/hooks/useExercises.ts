/**
 * React Query hooks for exercises (list + create).
 */

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { getExercises, createExercise as apiCreateExercise } from "@/lib/api-client";
import type { Exercise } from "@/lib/types";

export function useExercises() {
  return useQuery({
    queryKey: ["exercises"],
    queryFn: getExercises,
  });
}

export function useCreateExercise() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ name, tags }: { name: string; tags: string[] }) =>
      apiCreateExercise(name, tags),
    onSuccess: () => {
      // Refetch exercises list so sidebar / dashboard stay fresh
      queryClient.invalidateQueries({ queryKey: ["exercises"] });
    },
  });
}


