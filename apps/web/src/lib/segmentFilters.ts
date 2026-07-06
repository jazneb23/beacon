import {
  getHealthSegment,
  matchesSegmentFilters,
  type AccountSegmentFilters,
  type HealthSegment,
} from "@beacon/shared";

import type { BoardRow } from "./boardData";

/** Keep only the rows that match the active segment filters. */
export function filterRowsBySegment(
  rows: BoardRow[],
  filters: AccountSegmentFilters,
): BoardRow[] {
  return rows.filter((row) => matchesSegmentFilters(row.account, row.score, filters));
}

/** Urgency rank so at-risk rows sort above warning, and warning above healthy. */
const SEGMENT_RANK: Record<Exclude<HealthSegment, "all">, number> = {
  "at-risk": 0,
  warning: 1,
  healthy: 2,
};

/** Sort rows by urgency band, then by lowest score first. */
export function sortRowsByUrgency(rows: BoardRow[]): BoardRow[] {
  return [...rows].sort((a, b) => {
    const rankDelta =
      SEGMENT_RANK[getHealthSegment(a.score.score)] -
      SEGMENT_RANK[getHealthSegment(b.score.score)];
    if (rankDelta !== 0) {
      return rankDelta;
    }
    return a.score.score - b.score.score;
  });
}
