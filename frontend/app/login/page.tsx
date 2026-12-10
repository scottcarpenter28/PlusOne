"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth";

/**
 * B8 — Login page.
 * Navy background, centered card form, light input fields.
 */
export default function LoginPage() {
  const router = useRouter();
  const { login, loading: authLoading } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(ev: FormEvent) {
    ev.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      await login(email, password);
      // After login, check whether the user has a profile yet
      const hasProfile = await checkProfileExists();
      router.push(hasProfile ? "/placeholder" : "/profile/create");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login failed");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-secondary">
      <div className="w-full max-w-md rounded-2xl bg-third p-8 shadow-xl space-y-6">
        {/* Header */}
        <div className="text-center space-y-2">
          <h1 className="text-3xl font-bold text-primary">Sign in</h1>
          <p className="text-fourth text-sm">
            Enter your credentials to access your fitness tracker.
          </p>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          {/* Email */}
          <label className="block space-y-1">
            <span className="text-sm text-fourth">Email</span>
            <input
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-lg border border-primary bg-primary px-3 py-2 text-third placeholder:text-fourth outline-none transition focus:border-fourth focus:ring-1 focus:ring-fourth"
              placeholder="you@example.com"
            />
          </label>

          {/* Password */}
          <label className="block space-y-1">
            <span className="text-sm text-fourth">Password</span>
            <input
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-lg border border-primary bg-primary px-3 py-2 text-third placeholder:text-fourth outline-none transition focus:border-fourth focus:ring-1 focus:ring-fourth"
              placeholder="••••••••"
            />
          </label>

          {/* Error message */}
          {error && (
            <p className="rounded-lg bg-red-900/30 px-3 py-2 text-sm text-red-400">
              {error}
            </p>
          )}

          {/* Submit */}
          <button
            type="submit"
            disabled={submitting || authLoading}
            className="w-full rounded-full bg-primary px-8 py-3 text-base font-medium text-secondary hover:bg-fourth transition-colors disabled:cursor-not-allowed disabled:opacity-50"
          >
            {submitting ? "Processing…" : "Sign in"}
          </button>
        </form>

        {/* Link to register */}
        <p className="text-center text-sm text-fourth">
          Don&apos;t have an account?{" "}
          <a href="/register" className="font-medium text-primary hover:underline">
            Create one
          </a>
        </p>
      </div>
    </div>
  );
}

/** Check whether the authenticated user already has a profile saved. */
async function checkProfileExists(): Promise<boolean> {
  const token = sessionStorage.getItem("fitness-tracker-token");
  if (!token) return false;

  const res = await fetch("/api/user/profile", {
    headers: { Authorization: `Bearer ${token}` },
  });

  // 200 means a profile row exists; 401/403 means session is bad
  return res.status === 200;
}
