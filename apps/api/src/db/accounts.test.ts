import type { AccountSegmentFilters } from "@beacon/shared";
import type { Pool } from "pg";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { listAccountsWithLatestScore } from "./accounts.js";

/** Fake pg Pool exposing only the query method used by the DB layer. */
function fakePool(): { pool: Pool; query: ReturnType<typeof vi.fn> } {
  const query = vi.fn().mockResolvedValue({ rows: [] });
  return { pool: { query } as unknown as Pool, query };
}

/** Return the SQL text and bound params from the single query call. */
function lastCall(query: ReturnType<typeof vi.fn>): { sql: string; params: unknown[] } {
  const [sql, params] = query.mock.calls[0];
  return { sql, params: params ?? [] };
}

describe("listAccountsWithLatestScore", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("applies no WHERE clause without filters", async () => {
    const { pool, query } = fakePool();

    await listAccountsWithLatestScore(pool);

    const { sql, params } = lastCall(query);
    expect(sql).not.toContain("a.plan = ANY");
    expect(sql).not.toContain("hs.score <");
    expect(sql).not.toContain("hs.score >=");
    expect(params).toEqual([]);
  });

  it("filters by plan with a parameterized ANY clause", async () => {
    const { pool, query } = fakePool();
    const filters: AccountSegmentFilters = { health: "all", plans: ["pro", "enterprise"] };

    await listAccountsWithLatestScore(pool, filters);

    const { sql, params } = lastCall(query);
    expect(sql).toContain("a.plan = ANY($1)");
    expect(params).toEqual([["pro", "enterprise"]]);
  });

  it("filters the at-risk band below the threshold", async () => {
    const { pool, query } = fakePool();

    await listAccountsWithLatestScore(pool, { health: "at-risk", plans: [] });

    const { sql, params } = lastCall(query);
    expect(sql).toContain("hs.score < $1");
    expect(params).toEqual([40]);
  });

  it("filters the warning band with an inclusive range", async () => {
    const { pool, query } = fakePool();

    await listAccountsWithLatestScore(pool, { health: "warning", plans: [] });

    const { sql, params } = lastCall(query);
    expect(sql).toContain("hs.score >= $1 AND hs.score < $2");
    expect(params).toEqual([40, 70]);
  });

  it("combines plan and health filters with sequential placeholders", async () => {
    const { pool, query } = fakePool();

    await listAccountsWithLatestScore(pool, { health: "healthy", plans: ["free"] });

    const { sql, params } = lastCall(query);
    expect(sql).toContain("a.plan = ANY($1) AND hs.score >= $2");
    expect(params).toEqual([["free"], 70]);
  });
});
