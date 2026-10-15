import type { SegmentChip } from "@beacon/shared";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { ActiveFilterChips } from "./ActiveFilterChips";

const chips: SegmentChip[] = [
  { key: "health-at-risk", label: "At Risk (<40)", dimension: "health", value: "at-risk" },
  { key: "plan-enterprise", label: "Enterprise", dimension: "plan", value: "enterprise" },
];

afterEach(() => {
  cleanup();
});

describe("ActiveFilterChips", () => {
  it("renders nothing when there are no active filters", () => {
    const { container } = render(
      <ActiveFilterChips chips={[]} onRemove={vi.fn()} onClearAll={vi.fn()} />,
    );
    expect(container).toBeEmptyDOMElement();
  });

  it("removes an individual chip when clicked", () => {
    const onRemove = vi.fn();
    render(<ActiveFilterChips chips={chips} onRemove={onRemove} onClearAll={vi.fn()} />);

    fireEvent.click(screen.getByRole("button", { name: "Remove Enterprise filter" }));
    expect(onRemove).toHaveBeenCalledWith(chips[1]);
  });

  it("clears all filters via the reset button", () => {
    const onClearAll = vi.fn();
    render(<ActiveFilterChips chips={chips} onRemove={vi.fn()} onClearAll={onClearAll} />);

    fireEvent.click(screen.getByRole("button", { name: "Clear all" }));
    expect(onClearAll).toHaveBeenCalled();
  });
});
