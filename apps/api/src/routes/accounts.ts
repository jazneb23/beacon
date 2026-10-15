import { parseSegmentSearchParams } from "@beacon/shared";
import { Router } from "express";
import type { Pool } from "pg";
import { getAccountWithHistory, listAccountsWithLatestScore } from "../db/accounts.js";
import { asyncHandler, sendData, sendError } from "../http.js";

/** Read a single string query param, ignoring arrays and other shapes. */
function queryString(value: unknown): string | null {
  return typeof value === "string" ? value : null;
}

/** Account listing and detail routes. */
export function createAccountsRouter(pool: Pool): Router {
  const router = Router();

  router.get(
    "/",
    asyncHandler(async (req, res) => {
      const filters = parseSegmentSearchParams({
        health: queryString(req.query.health),
        plan: queryString(req.query.plan),
      });
      const accounts = await listAccountsWithLatestScore(pool, filters);
      sendData(res, accounts);
    }),
  );

  router.get(
    "/:id",
    asyncHandler(async (req, res) => {
      const accountId = req.params.id;
      if (!accountId || Array.isArray(accountId)) {
        sendError(res, "Account not found", 404);
        return;
      }

      const account = await getAccountWithHistory(pool, accountId);
      if (!account) {
        sendError(res, "Account not found", 404);
        return;
      }
      sendData(res, account);
    }),
  );

  return router;
}
