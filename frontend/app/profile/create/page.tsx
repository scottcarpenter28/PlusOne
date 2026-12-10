/**
 * B9 — Profile creation page for new users.
 * Collects weight and distance unit preferences, then redirects to the WIP page.
 */
"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { getAccessToken } from "@/lib/auth";

export default function ProfileCreatePage() {
  const router = useRouter();
  const [weightUnit, setWeightUnit] = useState("LB");
  const [distanceUnit, setDistanceUnit] = useState("MI");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(ev: FormEvent) {
    ev.preventDefault();
    setError(null);
    setSaving(true);

    try {
      const token = getAccessToken();
      if (!token) {
        router.push("/login");
        return;
      }

      const res = await fetch("/api/user/profile", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ weight_unit: weightUnit, distance_unit: distanceUnit }),
      });

      if (!res.ok) {
        throw new Error("Failed to save profile");
      }

      router.push("/placeholder");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-secondary">
      <div className="w-full max-w-md rounded-2xl bg-third p-8 shadow-xl space-y-6">
        {/* Header */}
        <div className="text-center space-y-2">
          <h1 className="text-3xl font-bold text-primary">Set your preferences</h1>
          <p className="text-fourth text-sm">
            Choose the units you use for tracking progress. You can always change these later.
          </p>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-6" noValidate>
          {/* Weight unit */}
          <fieldset>
            <legend className="mb-2 text-sm font-medium text-fourth">Weight unit</legend>
            <div className="flex gap-4">
              {(["LB", "KG"] as const).map((unit) => (
                <label
                  key={unit}
                  className={`flex flex-1 cursor-pointer items-center justify-center rounded-lg border px-4 py-3 text-sm font-medium transition ${
                    weightUnit === unit
                      ? "border-fourth bg-fourth/20 text-primary"
                      : "border-primary/30 bg-transparent text-fourth hover:border-primary/60"
                  }`}
                >
                  <input
                    type="radio"
                    name="weight_unit"
                    value={unit}
                    checked={weightUnit === unit}
                    onChange={() => setWeightUnit(unit)}
                    className="sr-only"
                  />
                  {unit}
                </label>
              ))}
            </div>
          </fieldset>

          {/* Distance unit */}
          <fieldset>
            <legend className="mb-2 text-sm font-medium text-fourth">Distance unit</legend>
            <div className="flex gap-4">
              {(["MI", "KM"] as const).map((unit) => (
                <label
                  key={unit}
                  className={`flex flex-1 cursor-pointer items-center justify-center rounded-lg border px-4 py-3 text-sm font-medium transition ${
                    distanceUnit === unit
                      ? "border-fourth bg-fourth/20 text-primary"
                      : "border-primary/30 bg-transparent text-fourth hover:border-primary/60"
                  }`}
                >
                  <input
                    type="radio"
                    name="distance_unit"
                    value={unit}
                    checked={distanceUnit === unit}
                    onChange={() => setDistanceUnit(unit)}
                    className="sr-only"
                  />
                  {unit}
                </label>
              ))}
            </div>
          </fieldset>

          {/* Error message */}
          {error && (
            <p className="rounded-lg bg-red-900/30 px-3 py-2 text-sm text-red-400">
              {error}
            </p>
          )}

          {/* Submit */}
          <button
            type="submit"
            disabled={saving}
            className="w-full rounded-full bg-primary px-8 py-3 text-base font-medium text-secondary hover:bg-fourth transition-colors disabled:cursor-not-allowed disabled:opacity-50"
          >
            {saving ? "Saving…" : "Save & continue"}
          </button>
        </form>

        {/* Link to register */}
        <p className="text-center text-sm text-fourth">
          Need an account?{" "}
          <a href="/register" className="font-medium text-primary hover:underline">
            Create one
          </a>
        </p>
      </div>
    </div>
  );
}
