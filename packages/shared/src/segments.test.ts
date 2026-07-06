import { describe, expect, it } from "vitest";

import {
  DEFAULT_SEGMENT_FILTERS,
  getActiveSegmentChips,
  getHealthSegment,
  isDefaultSegmentView,
  matchesSegmentFilters,
  parseSegmentSearchParams,
  segmentFiltersToSearchParams,
  type Account,
  type AccountSegmentFilters,
  type HealthScore,
} from "./index.js";

/** Build an account for filter fixtures. */
function account(id: string, plan: Account["plan"]): Account {
  return { id, name: id, plan };
}

/** Build a latest health score for a given numeric value. */
function score(value: number): HealthScore {
  return {
    accountId: "acct",
    score: value,
    trend: "flat",
    drivers: [],
    updatedAt: "2026-06-20T12:00:00Z",
  };
}

describe("getHealthSegment", () => {
  it("maps scores to bands at the threshold boundaries", () => {
    expect(getHealthSegment(39)).toBe("at-risk");
    expect(getHealthSegment(40)).toBe("warning");
    expect(getHealthSegment(69)).toBe("warning");
    expect(getHealthSegment(70)).toBe("healthy");
  });
});

describe("matchesSegmentFilters", () => {
  it("passes everything with the default filters", () => {
    expect(
      matchesSegmentFilters(account("a", "free"), score(20), DEFAULT_SEGMENT_FILTERS),
    ).toBe(true);
  });

  it("filters by health band", () => {
    const filters: AccountSegmentFilters = { health: "at-risk", plans: [] };
    expect(matchesSegmentFilters(account("a", "pro"), score(30), filters)).toBe(true);
    expect(matchesSegmentFilters(account("a", "pro"), score(55), filters)).toBe(false);
  });

  it("excludes accounts without a score from band filters", () => {
    const filters: AccountSegmentFilters = { health: "warning", plans: [] };
    expect(matchesSegmentFilters(account("a", "pro"), null, filters)).toBe(false);
  });

  it("filters by plan with OR semantics", () => {
    const filters: AccountSegmentFilters = { health: "all", plans: ["pro", "enterprise"] };
    expect(matchesSegmentFilters(account("a", "enterprise"), score(80), filters)).toBe(true);
    expect(matchesSegmentFilters(account("a", "free"), score(80), filters)).toBe(false);
  });

  it("combines health and plan with AND semantics", () => {
    const filters: AccountSegmentFilters = { health: "at-risk", plans: ["enterprise"] };
    expect(matchesSegmentFilters(account("a", "enterprise"), score(30), filters)).toBe(true);
    expect(matchesSegmentFilters(account("a", "enterprise"), score(80), filters)).toBe(false);
    expect(matchesSegmentFilters(account("a", "free"), score(30), filters)).toBe(false);
  });
});

describe("parseSegmentSearchParams", () => {
  it("parses valid health and plan params", () => {
    expect(parseSegmentSearchParams({ health: "at-risk", plan: "enterprise" })).toEqual({
      health: "at-risk",
      plans: ["enterprise"],
    });
  });

  it("keeps canonical plan order and drops unknown values", () => {
    expect(parseSegmentSearchParams({ plan: "enterprise,free,bogus" })).toEqual({
      health: "all",
      plans: ["free", "enterprise"],
    });
  });

  it("falls back to defaults for missing or invalid input", () => {
    expect(parseSegmentSearchParams({ health: "nonsense", plan: null })).toEqual(
      DEFAULT_SEGMENT_FILTERS,
    );
  });
});

describe("segmentFiltersToSearchParams", () => {
  it("omits default dimensions", () => {
    expect(segmentFiltersToSearchParams(DEFAULT_SEGMENT_FILTERS)).toEqual({});
  });

  it("serializes active filters", () => {
    expect(
      segmentFiltersToSearchParams({ health: "at-risk", plans: ["pro", "enterprise"] }),
    ).toEqual({ health: "at-risk", plan: "pro,enterprise" });
  });

  it("round-trips through parseSegmentSearchParams", () => {
    const filters: AccountSegmentFilters = { health: "warning", plans: ["free", "pro"] };
    const params = segmentFiltersToSearchParams(filters);
    expect(parseSegmentSearchParams(params)).toEqual(filters);
  });
});

describe("isDefaultSegmentView", () => {
  it("is true only when nothing is filtered", () => {
    expect(isDefaultSegmentView(DEFAULT_SEGMENT_FILTERS)).toBe(true);
    expect(isDefaultSegmentView({ health: "at-risk", plans: [] })).toBe(false);
    expect(isDefaultSegmentView({ health: "all", plans: ["pro"] })).toBe(false);
  });
});

describe("getActiveSegmentChips", () => {
  it("returns no chips for the default view", () => {
    expect(getActiveSegmentChips(DEFAULT_SEGMENT_FILTERS)).toEqual([]);
  });

  it("builds labelled chips for each active dimension", () => {
    const chips = getActiveSegmentChips({ health: "at-risk", plans: ["enterprise"] });
    expect(chips).toEqual([
      { key: "health-at-risk", label: "At Risk (<40)", dimension: "health", value: "at-risk" },
      { key: "plan-enterprise", label: "Enterprise", dimension: "plan", value: "enterprise" },
    ]);
  });
});
