import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { NewExerciseModal } from "../../components/NewExerciseModal";

afterEach(() => {
  document.body.innerHTML = "";
});

function mount() {
  const onClose = vi.fn();
  const onSubmit = vi.fn();
  render(<NewExerciseModal onClose={onClose} onSubmit={onSubmit} />);
  return { onClose, onSubmit };
}

describe("NewExerciseModal", () => {
  it("renders with the heading and input fields", () => {
    mount();
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(screen.getByLabelText(/exercise name/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/tags/i)).toBeInTheDocument();
  });

  it("calls onSubmit with correct values when form is submitted", async () => {
    const { onSubmit } = mount();
    fireEvent.change(screen.getByLabelText(/exercise name/i), { target: { value: "Bench Press" } });
    fireEvent.change(screen.getByLabelText(/tags/i), { target: { value: "chest, compound" } });

    fireEvent.click(screen.getByRole("button", { name: /create/i }));

    expect(onSubmit).toHaveBeenCalledWith("Bench Press", ["chest", "compound"]);
  });

  it("closes on backdrop click", async () => {
    const user = userEvent.setup();
    const { onClose } = mount();

    await user.click(screen.getByRole("dialog"));
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});
