import { AT_RISK_THRESHOLD } from "@beacon/shared";
import { Router } from "express";
import type { Pool } from "pg";
import { listLowScoreAlerts } from "../db/alerts.js";
import { asyncHandler, sendData } from "../http.js";

/** Alert routes: accounts that crossed a health threshold. */
export function createAlertsRouter(pool: Pool): Router {
  const router = Router();

  router.get(
    "/",
    asyncHandler(async (_req, res) => {
      const alerts = await listLowScoreAlerts(pool, AT_RISK_THRESHOLD);
      sendData(res, alerts);
    }),
  );

  return router;
}
