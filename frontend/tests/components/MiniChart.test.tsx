import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { MiniChart } from "../../components/MiniChart";

describe("MiniChart", () => {
  const data = [
    { date: "2025-01-01", weight: 135 },
    { date: "2025-01-08", weight: 140 },
    { date: "2025-01-15", weight: 142 },
  ];

  it("renders an area chart when given data", () => {
    const { container } = render(<MiniChart data={data} />);
    // ResponsiveContainer wraps content in a div with class from Recharts
    const wrapper = container.querySelector(".recharts-responsive-container");
    expect(wrapper).toBeInTheDocument();
  });

  it("shows placeholder text when no data provided", () => {
    render(<MiniChart data={[]} />);
    expect(screen.getByText("No data")).toBeInTheDocument();
  });

  it("applies custom height prop", () => {
    const { container } = render(
      <MiniChart data={data} strokeColor="#4ade80" height={120} />,
    );
    const wrapper = container.querySelector(".recharts-responsive-container");
    expect(wrapper).toHaveAttribute("style", "width: 100%; height: 120px; min-width: 0px;");
  });
});
