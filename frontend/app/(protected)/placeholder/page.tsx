/**
 * Placeholder — redirects to the real dashboard.
 */

"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function PlaceholderPage() {
  const router = useRouter();

  useEffect(() => {
    router.push("/dashboard");
  }, [router]);

  return (
    <div className="flex min-h-screen items-center justify-center">
      <div className="space-y-4 text-center">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-primary/30 border-t-primary mx-auto" />
        <p className="text-fourth">Loading dashboard…</p>
      </div>
    </div>
  );
}
