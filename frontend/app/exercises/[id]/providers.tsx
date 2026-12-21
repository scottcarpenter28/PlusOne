/**
 * Combines QueryClientProvider + ToastProvider for exercise detail pages.
 */

"use client";

import { type ReactNode, useRef } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ToastProvider } from "@/components/Toast";

interface ProvidersProps {
  children: ReactNode;
}

export function ExerciseProviders({ children }: ProvidersProps) {
  const queryClientRef = useRef<QueryClient | null>(null);
  if (!queryClientRef.current) {
    queryClientRef.current = new QueryClient({
      defaultOptions: {
        queries: { staleTime: 5 * 60 * 1000, retry: 1 },
      },
    });
  }

  return (
    <QueryClientProvider client={queryClientRef.current}>
      <ToastProvider>{children}</ToastProvider>
    </QueryClientProvider>
  );
}
