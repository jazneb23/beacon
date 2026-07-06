"use client";

import { getHealthSegment, type HealthSegment } from "@beacon/shared";
import Link from "next/link";
import { type CSSProperties, type ReactElement } from "react";

import type { BoardRow } from "../../lib/boardData";
import { getHealthScoreColor, type HealthScoreBand } from "../ui/healthScoreBand";
import { HealthScoreBadge } from "../ui/HealthScoreBadge";
import styles from "./WorklistRow.module.css";

const PLAN_LABEL: Record<BoardRow["account"]["plan"], string> = {
  free: "Free",
  pro: "Pro",
  enterprise: "Enterprise",
};

/** Map a segment to the band color and one-line descriptor for a filtered row. */
const SEGMENT_META: Record<
  Exclude<HealthSegment, "all">,
  { band: HealthScoreBand; reason: string; action: string; tone: "primary" | "secondary" }
> = {
  "at-risk": { band: "red", reason: "At risk", action: "Draft outreach", tone: "primary" },
  warning: { band: "amber", reason: "Needs a check-in", action: "Review account", tone: "secondary" },
  healthy: { band: "green", reason: "Healthy", action: "View account", tone: "secondary" },
};

type SegmentRowProps = {
  row: BoardRow;
  index?: number;
};

/** A single account row for a filtered segment view, across every health band. */
export function SegmentRow({ row, index = 0 }: SegmentRowProps): ReactElement {
  const { account, score } = row;
  const meta = SEGMENT_META[getHealthSegment(score.score)];
  const accentColor = getHealthScoreColor(meta.band);

  const rowStyle: CSSProperties = {
    borderLeftColor: accentColor,
    animationDelay: `${index * 50}ms`,
  };

  return (
    <Link
      href={`/accounts/${account.id}`}
      className={styles.row}
      style={rowStyle}
      aria-label={`View ${account.name}`}
    >
      <div className={styles.main}>
        <div className={styles.topline}>
          <h2 className={styles.name}>{account.name}</h2>
          <span className={styles.plan}>{PLAN_LABEL[account.plan]}</span>
        </div>
        <span className={styles.reason} style={{ color: accentColor }}>
          {meta.reason}
        </span>
      </div>

      <div className={styles.right}>
        <HealthScoreBadge score={score.score} trend={score.trend} size="md" />
        <span className={styles.action} data-tone={meta.tone}>
          {meta.action}
          <span aria-hidden> →</span>
        </span>
      </div>
    </Link>
  );
}
