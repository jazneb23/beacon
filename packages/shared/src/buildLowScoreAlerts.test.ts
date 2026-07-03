import { describe, expect, it } from "vitest";
import {
  AT_RISK_THRESHOLD,
  buildLowScoreAlerts,
  type Account,
  type HealthScore,
} from "./index.js";

/** Build an account with an optional latest score for test fixtures. */
function account(
  id: string,
  name: string,
  score: number | null,
): Account & { latestScore: HealthScore | null } {
  return {
    id,
    name,
    plan: "pro",
    latestScore:
      score === null
        ? null
        : {
            accountId: id,
            score,
            trend: "down",
            drivers: [],
            updatedAt: "2026-06-26T10:00:00Z",
          },
  };
}

describe("buildLowScoreAlerts", () => {
  it("includes only accounts below the threshold, worst first", () => {
    const alerts = buildLowScoreAlerts([
      account("a", "Healthy Co", 82),
      account("b", "Struggling Co", 32),
      account("c", "Failing Co", 18),
    ]);

    expect(alerts.map((alert) => alert.accountId)).toEqual(["c", "b"]);
    expect(alerts[0]).toMatchObject({
      kind: "low_score",
      accountId: "c",
      accountName: "Failing Co",
      score: 18,
      threshold: AT_RISK_THRESHOLD,
    });
  });

  it("excludes accounts without a latest score", () => {
    const alerts = buildLowScoreAlerts([account("a", "No Score Co", null)]);

    expect(alerts).toEqual([]);
  });

  it("treats the threshold as exclusive", () => {
    const alerts = buildLowScoreAlerts([
      account("a", "At Boundary", 40),
      account("b", "Below Boundary", 39),
    ]);

    expect(alerts.map((alert) => alert.accountId)).toEqual(["b"]);
  });

  it("honors a custom threshold", () => {
    const alerts = buildLowScoreAlerts([account("a", "Mid Co", 55)], 60);

    expect(alerts.map((alert) => alert.accountId)).toEqual(["a"]);
    expect(alerts[0]?.threshold).toBe(60);
  });
});
