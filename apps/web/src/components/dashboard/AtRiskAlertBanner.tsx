"use client";

import type { Alert } from "@beacon/shared";
import { TriangleAlert } from "lucide-react";
import Link from "next/link";
import { Fragment, type ReactElement } from "react";

import { HealthScoreBadge } from "../ui/HealthScoreBadge";
import styles from "./AtRiskAlertBanner.module.css";

type AtRiskAlertBannerProps = {
  alerts: Alert[];
  loading: boolean;
};

/** Compact banner listing accounts whose score dropped below the threshold. */
export function AtRiskAlertBanner({
  alerts,
  loading,
}: AtRiskAlertBannerProps): ReactElement | null {
  if (loading || alerts.length === 0) {
    return null;
  }

  const threshold = alerts[0].threshold;
  const label = `${alerts.length} account${alerts.length === 1 ? "" : "s"} below ${threshold}`;

  return (
    <div className={styles.banner} role="alert">
      <TriangleAlert size={16} className={styles.icon} aria-hidden />
      <span className={styles.label}>{label}</span>
      <span className={styles.accounts}>
        {alerts.map((alert, index) => (
          <Fragment key={alert.accountId}>
            {index > 0 ? <span className={styles.separator}>·</span> : null}
            <Link
              className={styles.account}
              href={`/accounts/${alert.accountId}`}
              data-testid={`alert-account-${alert.accountId}`}
            >
              <span>{alert.accountName}</span>
              <HealthScoreBadge score={alert.score} trend={alert.trend} size="sm" />
            </Link>
          </Fragment>
        ))}
      </span>
      <Link
        className={styles.viewAll}
        href="/accounts?filter=at-risk"
        data-testid="alerts-view-all"
      >
        View all
      </Link>
    </div>
  );
}
