import type { AccountSegmentFilters, HealthScore } from "@beacon/shared";
import { describe, expect, it } from "vitest";

import type { BoardRow } from "./boardData";
import { filterRowsBySegment, sortRowsByUrgency } from "./segmentFilters";

/** Build a board row for filtering fixtures. */
function makeRow(
  id: string,
  plan: BoardRow["account"]["plan"],
  score: number,
): BoardRow {
  const healthScore: HealthScore = {
    accountId: id,
    score,
    trend: "flat",
    drivers: [],
    updatedAt: "2026-06-20T12:00:00Z",
  };
  return { account: { id, name: id, plan }, score: healthScore, scoreHistory: [score] };
}

const rows: BoardRow[] = [
  makeRow("free-red", "free", 30),
  makeRow("pro-amber", "pro", 55),
  makeRow("enterprise-green", "enterprise", 90),
  makeRow("enterprise-red", "enterprise", 20),
];

describe("filterRowsBySegment", () => {
  it("returns every row for the default filters", () => {
    const filters: AccountSegmentFilters = { health: "all", plans: [] };
    expect(filterRowsBySegment(rows, filters)).toHaveLength(4);
  });

  it("combines health and plan dimensions", () => {
    const filters: AccountSegmentFilters = { health: "at-risk", plans: ["enterprise"] };
    expect(filterRowsBySegment(rows, filters).map((row) => row.account.id)).toEqual([
      "enterprise-red",
    ]);
  });
});

describe("sortRowsByUrgency", () => {
  it("orders at-risk before warning before healthy, then by lowest score", () => {
    expect(sortRowsByUrgency(rows).map((row) => row.account.id)).toEqual([
      "enterprise-red",
      "free-red",
      "pro-amber",
      "enterprise-green",
    ]);
  });

  it("does not mutate the input array", () => {
    const original = [...rows];
    sortRowsByUrgency(rows);
    expect(rows).toEqual(original);
  });
});
