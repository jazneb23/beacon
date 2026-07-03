"use client";

import type { ReactElement } from "react";

import { useAlerts } from "../../hooks/useAlerts";
import { AtRiskAlertBanner } from "./AtRiskAlertBanner";
import { FocusBoard } from "./FocusBoard";

/** Health Board: focused worklist of the accounts that need attention now. */
export function LiveHealthBoard(): ReactElement {
  const { alerts, loading } = useAlerts();

  return (
    <>
      <AtRiskAlertBanner alerts={alerts} loading={loading} />
      <FocusBoard />
    </>
  );
}
