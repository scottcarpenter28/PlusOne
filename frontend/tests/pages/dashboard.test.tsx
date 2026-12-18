import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, fireEvent, act } from "@testing-library/react";
import DashboardPage from "../../app/(protected)/dashboard/page";

vi.mock("../../lib/auth", () => ({
  getAccessToken: vi.fn(() => "test-jwt-token"),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
}));

const mockExercises = [
  { id: "1", name: "Bench Press", tags: ["chest"], created_at: "2025-01-15T00:00:00Z" },
  { id: "2", name: "Squat", tags: ["legs"], created_at: "2025-01-14T00:00:00Z" },
];

afterEach(() => {
  vi.unstubAllGlobals();
});

async function flushMicrotasks() {
  await new Promise((resolve) => setTimeout(resolve, 0));
}

describe("DashboardPage", () => {
  it("shows a loading skeleton on mount", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockImplementation(() => new Promise(() => {})),
    );

    render(<DashboardPage />);
    expect(screen.getByText(/loading exercises/i)).toBeInTheDocument();
  });

  it("displays exercise cards after data loads", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: () => Promise.resolve(mockExercises),
      }),
    );

    render(<DashboardPage />);
    await flushMicrotasks();

    expect(screen.getByText("Bench Press")).toBeInTheDocument();
    expect(screen.getByText("Squat")).toBeInTheDocument();
  });

  it("shows error message when API fails", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({ ok: false, status: 500, json: () => Promise.resolve(null) }),
    );

    render(<DashboardPage />);
    await flushMicrotasks();

    expect(screen.getByText(/something went wrong/i)).toBeInTheDocument();
  });

  it("renders Add Exercise button", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({ ok: true, status: 200, json: () => Promise.resolve(mockExercises) }),
    );

    render(<DashboardPage />);
    await flushMicrotasks();

    expect(screen.getByRole("button", { name: /add exercise/i })).toBeInTheDocument();
  });

  it("renders empty state with Add Exercise CTA when no exercises exist", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({ ok: true, status: 200, json: () => Promise.resolve([]) }),
    );

    render(<DashboardPage />);
    await flushMicrotasks();

    expect(screen.getByRole("heading", { name: /your exercises/i })).toBeInTheDocument();
    expect(screen.getByText(/track your workouts/i)).toBeInTheDocument();
    const addBtn = screen.getByRole("button", { name: /add exercise/i });
    expect(addBtn).toBeInTheDocument();
  });
});
