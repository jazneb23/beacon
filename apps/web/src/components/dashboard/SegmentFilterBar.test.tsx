import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { SegmentFilterBar } from "./SegmentFilterBar";

afterEach(() => {
  cleanup();
});

describe("SegmentFilterBar", () => {
  it("marks the active health band and selected plans as pressed", () => {
    render(
      <SegmentFilterBar
        health="at-risk"
        plans={["enterprise"]}
        onHealthChange={vi.fn()}
        onPlanToggle={vi.fn()}
      />,
    );

    expect(screen.getByRole("button", { name: "At Risk (<40)" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(screen.getByRole("button", { name: "Enterprise" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(screen.getByRole("button", { name: "Free" })).toHaveAttribute(
      "aria-pressed",
      "false",
    );
  });

  it("emits health and plan changes on click", () => {
    const onHealthChange = vi.fn();
    const onPlanToggle = vi.fn();
    render(
      <SegmentFilterBar
        health="all"
        plans={[]}
        onHealthChange={onHealthChange}
        onPlanToggle={onPlanToggle}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Warning (40–69)" }));
    expect(onHealthChange).toHaveBeenCalledWith("warning");

    fireEvent.click(screen.getByRole("button", { name: "Pro" }));
    expect(onPlanToggle).toHaveBeenCalledWith("pro");
  });
});
