/**
 * Shared auth helpers: store/retrieve tokens, authenticated fetch,
 * and a React hook that exposes the current user + login/logout.
 */

import { useState, useEffect, useCallback } from "react";

const TOKEN_KEY = "fitness-tracker-token";
const USER_KEY = "fitness-tracker-user";

// ---- Token storage (memory + cookies) ----

export function getAccessToken(): string | null {
  if (typeof window === "undefined") return null;
  return sessionStorage.getItem(TOKEN_KEY);
}

export function storeToken(token: string): void {
  if (typeof window === "undefined") return;
  sessionStorage.setItem(TOKEN_KEY, token);
}

export function clearToken(): void {
  if (typeof window === "undefined") return;
  sessionStorage.removeItem(TOKEN_KEY);
  sessionStorage.removeItem(USER_KEY);
}

// ---- Authenticated fetch wrapper ----

const API_URL = process.env.NEXT_PUBLIC_API_URL || "/api";

async function fetchAuthenticated(
  path: string,
  options: RequestInit = {},
): Promise<Response> {
  const token = getAccessToken();
  const headers: Record<string, string> = {
    ...(options.headers as Record<string, string> | undefined),
  };

  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  // Default content-type for POST/PUT/PATCH with JSON body
  if (options.body && typeof options.body === "string") {
    headers["Content-Type"] = "application/json";
  }

  return fetch(`${API_URL}${path}`, { ...options, headers });
}

// ---- Types ----

export interface UserPayload {
  id: string;
  email: string;
  created_at: string;
}

// ---- React hook ----

export function useAuth() {
  const [user, setUser] = useState<UserPayload | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Hydrate user from sessionStorage on mount
    const storedUser = sessionStorage.getItem(USER_KEY);
    if (storedUser) {
      try {
        setUser(JSON.parse(storedUser));
      } catch {
        clearToken();
      }
    }
    setLoading(false);
  }, []);

  /** Log in and persist the user profile. Returns true if a profile was already created during register. */
  const login = useCallback(
    async (email: string, password: string): Promise<boolean> => {
      const res = await fetch(`${API_URL}/api/auth/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      if (!res.ok) {
        throw new Error("Login failed");
      }

      const data = (await res.json()) as { access_token: string };
      storeToken(data.access_token);

      // Fetch and cache the user profile
      const userRes = await fetchAuthenticated("/api/auth/me");
      if (!userRes.ok) {
        clearToken();
        throw new Error("Could not fetch user profile after login");
      }

      const userData = (await userRes.json()) as UserPayload;
      sessionStorage.setItem(USER_KEY, JSON.stringify(userData));
      setUser(userData);
      return false; // existing user — no profile_created flag
    },
    [],
  );

  /** Register a new user. Returns true if the default profile was auto-created (always true). */
  const register = useCallback(
    async (email: string, password: string): Promise<boolean> => {
      const res = await fetch(`${API_URL}/api/auth/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      if (!res.ok) {
        const errText = await res.text();
        throw new Error(errText || "Registration failed");
      }

      const data = (await res.json()) as { user: UserPayload; profile_created: boolean };
      return data.profile_created; // true when register auto-created the profile
    },
    [],
  );

  /** Log out and clear persisted state. */
  const logout = useCallback(() => {
    clearToken();
    setUser(null);
  }, []);

  return { user, login, register, logout, loading };
}

/**
 * Fetch the authenticated user's profile.
 * Call from the client after login to check whether a profile exists.
 */
export async function fetchProfile(): Promise<{
  weight_unit: string;
  distance_unit: string;
} | null> {
  const token = getAccessToken();
  if (!token) return null;

  const res = await fetchAuthenticated("/api/user/profile");
  if (!res.ok) return null;

  return res.json() as Promise<{ weight_unit: string; distance_unit: string }>;
}

