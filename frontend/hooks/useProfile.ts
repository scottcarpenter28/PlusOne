/**
 * User profile (weight/distance units) — fetched via fetchProfile() from auth.ts.
 * Hydrates once from sessionStorage on mount, then keeps it in React state.
 */

import { useState, useEffect } from "react";
import { useAuth } from "@/lib/auth";
import { fetchProfile } from "@/lib/auth";

export interface UserProfilePrefs {
  weight_unit: "LB" | "KG";
  distance_unit: "MI" | "KM";
}

/**
 * Returns the user's current unit preferences.
 * Hydrates from sessionStorage (populated at login) first, then fetches fresh
 * from the API on mount if no cached profile exists.
 */
export function useUserProfile(): UserProfilePrefs {
  const { user } = useAuth();

  // Start from sessionStorage values (populated during login)
  const [prefs, setPrefs] = useState<UserProfilePrefs | null>(null);

  useEffect(() => {
    // Hydrate from sessionStorage first
    if (typeof window !== "undefined") {
      const cachedUser = sessionStorage.getItem("fitness-tracker-user");
      if (cachedUser) {
        try {
          const parsed = JSON.parse(cachedUser) as typeof user;
          if (parsed?.weight_unit && parsed?.distance_unit) {
            setPrefs({
              weight_unit: parsed.weight_unit,
              distance_unit: parsed.distance_unit,
            });
          }
        } catch {
          // ignore parse errors
        }
      }
    }
  }, []);

  // Fetch fresh profile on mount if no cached data (fallback)
  useEffect(() => {
    let cancelled = false;
    fetchProfile().then((profile) => {
      if (!cancelled && profile) {
        setPrefs({
          weight_unit: profile.weight_unit as "LB" | "KG",
          distance_unit: profile.distance_unit as "MI" | "KM",
        });
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  // Merge with session storage values if available
  useEffect(() => {
    if (user?.weight_unit && user?.distance_unit) {
      setPrefs({
        weight_unit: user.weight_unit,
        distance_unit: user.distance_unit,
      });
    }
  }, [user]);

  return prefs ?? { weight_unit: "LB", distance_unit: "MI" }; // defaults
}
