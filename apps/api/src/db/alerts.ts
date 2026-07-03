import {
  buildLowScoreAlerts,
  type Account,
  type Alert,
  type HealthScore,
  type ScoreDriver,
} from "@beacon/shared";
import type { Pool } from "pg";

type LowScoreRow = {
  id: string;
  name: string;
  plan: Account["plan"];
  account_id: string;
  score: number;
  trend: HealthScore["trend"];
  drivers: ScoreDriver[];
  updated_at: Date;
};

/** List alerts for accounts whose latest score is below the threshold. */
export async function listLowScoreAlerts(
  pool: Pool,
  threshold: number,
): Promise<Alert[]> {
  const result = await pool.query<LowScoreRow>(
    `SELECT a.id, a.name, a.plan,
            hs.account_id, hs.score, hs.trend, hs.drivers, hs.updated_at
     FROM accounts a
     JOIN LATERAL (
       SELECT account_id, score, trend, drivers, updated_at
       FROM health_scores
       WHERE account_id = a.id
       ORDER BY updated_at DESC
       LIMIT 1
     ) hs ON true
     WHERE hs.score < $1
     ORDER BY hs.score ASC, a.name`,
    [threshold],
  );

  const accounts = result.rows.map((row) => ({
    id: row.id,
    name: row.name,
    plan: row.plan,
    latestScore: {
      accountId: row.account_id,
      score: row.score,
      trend: row.trend,
      drivers: row.drivers,
      updatedAt: row.updated_at.toISOString(),
    },
  }));

  return buildLowScoreAlerts(accounts, threshold);
}
