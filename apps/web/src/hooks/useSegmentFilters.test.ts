import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

const replace = vi.fn();
let searchParams = new URLSearchParams();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace }),
  usePathname: () => "/",
  useSearchParams: () => searchParams,
}));

import { useSegmentFilters } from "./useSegmentFilters";

afterEach(() => {
  replace.mockClear();
  searchParams = new URLSearchParams();
});

describe("useSegmentFilters", () => {
  it("parses filters and chips from the current URL", () => {
    searchParams = new URLSearchParams("health=at-risk&plan=enterprise");
    const { result } = renderHook(() => useSegmentFilters());

    expect(result.current.filters).toEqual({ health: "at-risk", plans: ["enterprise"] });
    expect(result.current.isDefault).toBe(false);
    expect(result.current.chips.map((chip) => chip.key)).toEqual([
      "health-at-risk",
      "plan-enterprise",
    ]);
  });

  it("writes the selected health band to the URL", () => {
    const { result } = renderHook(() => useSegmentFilters());

    act(() => result.current.setHealth("warning"));
    expect(replace).toHaveBeenCalledWith("/?health=warning", { scroll: false });
  });

  it("toggles a plan on and off", () => {
    searchParams = new URLSearchParams("plan=pro");
    const { result } = renderHook(() => useSegmentFilters());

    act(() => result.current.togglePlan("pro"));
    expect(replace).toHaveBeenLastCalledWith("/", { scroll: false });
  });

  it("removes a single chip while keeping other dimensions", () => {
    searchParams = new URLSearchParams("health=at-risk&plan=free,pro");
    const { result } = renderHook(() => useSegmentFilters());

    act(() =>
      result.current.removeChip({
        key: "plan-free",
        label: "Free",
        dimension: "plan",
        value: "free",
      }),
    );
    expect(replace).toHaveBeenCalledWith("/?health=at-risk&plan=pro", { scroll: false });
  });

  it("clears everything back to the default view", () => {
    searchParams = new URLSearchParams("health=at-risk&plan=enterprise");
    const { result } = renderHook(() => useSegmentFilters());

    act(() => result.current.clearAll());
    expect(replace).toHaveBeenCalledWith("/", { scroll: false });
  });
});
