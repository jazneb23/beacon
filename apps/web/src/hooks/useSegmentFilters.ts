"use client";

import {
  DEFAULT_SEGMENT_FILTERS,
  getActiveSegmentChips,
  isDefaultSegmentView,
  parseSegmentSearchParams,
  segmentFiltersToSearchParams,
  type AccountPlan,
  type AccountSegmentFilters,
  type HealthSegment,
  type SegmentChip,
} from "@beacon/shared";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useMemo } from "react";

export type SegmentFilterControls = {
  filters: AccountSegmentFilters;
  chips: SegmentChip[];
  isDefault: boolean;
  setHealth: (health: HealthSegment) => void;
  togglePlan: (plan: AccountPlan) => void;
  removeChip: (chip: SegmentChip) => void;
  clearAll: () => void;
};

/** Read and write the Health Board segment filters as shareable URL query params. */
export function useSegmentFilters(): SegmentFilterControls {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const filters = useMemo(
    () =>
      parseSegmentSearchParams({
        health: searchParams.get("health"),
        plan: searchParams.get("plan"),
      }),
    [searchParams],
  );

  // Replace the URL so filtered views are shareable without adding history noise.
  const apply = useCallback(
    (next: AccountSegmentFilters) => {
      const query = new URLSearchParams(segmentFiltersToSearchParams(next)).toString();
      router.replace(query ? `${pathname}?${query}` : pathname, { scroll: false });
    },
    [router, pathname],
  );

  const setHealth = useCallback(
    (health: HealthSegment) => apply({ ...filters, health }),
    [apply, filters],
  );

  const togglePlan = useCallback(
    (plan: AccountPlan) => {
      const plans = filters.plans.includes(plan)
        ? filters.plans.filter((value) => value !== plan)
        : [...filters.plans, plan];
      apply({ ...filters, plans });
    },
    [apply, filters],
  );

  const removeChip = useCallback(
    (chip: SegmentChip) => {
      if (chip.dimension === "health") {
        apply({ ...filters, health: "all" });
        return;
      }
      apply({ ...filters, plans: filters.plans.filter((plan) => plan !== chip.value) });
    },
    [apply, filters],
  );

  const clearAll = useCallback(() => apply(DEFAULT_SEGMENT_FILTERS), [apply]);

  return {
    filters,
    chips: getActiveSegmentChips(filters),
    isDefault: isDefaultSegmentView(filters),
    setHealth,
    togglePlan,
    removeChip,
    clearAll,
  };
}
