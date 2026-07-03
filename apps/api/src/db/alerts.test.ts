import type { Alert, ScoreDriver } from "@beacon/shared";
import type { Pool } from "pg";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@beacon/shared", () => ({
  buildLowScoreAlerts: vi.fn(),
}));

import { buildLowScoreAlerts } from "@beacon/shared";
import { listLowScoreAlerts } from "./alerts.js";

const drivers: ScoreDriver[] = [
  { label: "Support volume", weight: 0.15, direction: "negative" },
];

/** Build a raw health_scores/accounts join row as returned by pool.query. */
function row(id: string, name: string, score: number) {
  return {
    id,
    name,
    plan: "pro" as const,
    account_id: id,
    score,
    trend: "down" as const,
    drivers,
    updated_at: new Date("2026-06-26T10:00:00Z"),
  };
}

/** Fake pg Pool exposing only the query method used by the DB layer. */
function fakePool(rows: ReturnType<typeof row>[]): {
  pool: Pool;
  query: ReturnType<typeof vi.fn>;
} {
  const query = vi.fn().mockResolvedValue({ rows });
  return { pool: { query } as unknown as Pool, query };
}

describe("listLowScoreAlerts", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("queries with the threshold filter and maps rows into camelCase accounts", async () => {
    const sentinel: Alert[] = [
      {
        kind: "low_score",
        accountId: "acct-risk",
        accountName: "Risky Co",
        score: 32,
        trend: "down",
        threshold: 40,
      },
    ];
    vi.mocked(buildLowScoreAlerts).mockReturnValue(sentinel);
    const { pool, query } = fakePool([row("acct-risk", "Risky Co", 32)]);

    const result = await listLowScoreAlerts(pool, 40);

    // The SQL applies the threshold as a parameterized filter.
    const [sql, params] = query.mock.calls[0];
    expect(sql).toContain("hs.score < $1");
    expect(params).toEqual([40]);

    // Rows are mapped from snake_case to the shared account/score shape.
    expect(buildLowScoreAlerts).toHaveBeenCalledWith(
      [
        {
          id: "acct-risk",
          name: "Risky Co",
          plan: "pro",
          latestScore: {
            accountId: "acct-risk",
            score: 32,
            trend: "down",
            drivers,
            updatedAt: "2026-06-26T10:00:00.000Z",
          },
        },
      ],
      40,
    );

    // The helper's result is returned unchanged.
    expect(result).toBe(sentinel);
  });

  it("forwards a custom threshold to both the query and the helper", async () => {
    vi.mocked(buildLowScoreAlerts).mockReturnValue([]);
    const { pool, query } = fakePool([]);

    const result = await listLowScoreAlerts(pool, 25);

    expect(query.mock.calls[0][1]).toEqual([25]);
    expect(buildLowScoreAlerts).toHaveBeenCalledWith([], 25);
    expect(result).toEqual([]);
  });
});
