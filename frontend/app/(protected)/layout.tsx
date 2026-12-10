/**
 * B10 — Protected-layout guard.
 * Checks for a valid JWT in sessionStorage on mount; redirects to /login if missing.
 */
"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { getAccessToken } from "@/lib/auth";

/** This layout wraps all pages under /placeholder and /profile. */
export default function ProtectedLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();

  useEffect(() => {
    if (!getAccessToken()) {
      router.push("/login");
    }
  }, [router]);

  // Prevent flash of unauthenticated content
  if (!getAccessToken()) {
    return null;
  }

  return <>{children}</>;
}
