"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth";

/**
 * Account registration page.
 * Navy background, centered card form — mirrors the login page design.
 */
export default function RegisterPage() {
  const router = useRouter();
  const { register, loading: authLoading } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(ev: FormEvent) {
    ev.preventDefault();
    setError(null);

    if (password !== confirmPassword) {
      setError("Passwords do not match");
      return;
    }

    if (password.length < 6) {
      setError("Password must be at least 6 characters");
      return;
    }

    setSubmitting(true);

    try {
      await register(email, password);
      // Register auto-creates a default profile → go straight to placeholder
      router.push("/placeholder");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Registration failed");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-secondary">
      <div className="w-full max-w-md rounded-2xl bg-third p-8 shadow-xl space-y-6">
        {/* Header */}
        <div className="text-center space-y-2">
          <h1 className="text-3xl font-bold text-primary">Create an account</h1>
          <p className="text-fourth text-sm">
            Enter your details below to get started with your fitness tracker.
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
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-lg border border-primary bg-primary px-3 py-2 text-third placeholder:text-fourth outline-none transition focus:border-fourth focus:ring-1 focus:ring-fourth"
              placeholder="••••••••"
            />
          </label>

          {/* Confirm password */}
          <label className="block space-y-1">
            <span className="text-sm text-fourth">Confirm password</span>
            <input
              type="password"
              required
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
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
            {submitting ? "Creating account…" : "Create account"}
          </button>
        </form>

        {/* Link to login */}
        <p className="text-center text-sm text-fourth">
          Already have an account?{" "}
          <a href="/login" className="font-medium text-primary hover:underline">
            Sign in
          </a>
        </p>
      </div>
    </div>
  );
}
