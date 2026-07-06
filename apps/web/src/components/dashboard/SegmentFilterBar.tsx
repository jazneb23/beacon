"use client";

import type { AccountPlan, HealthSegment } from "@beacon/shared";
import type { ReactElement } from "react";

import styles from "./SegmentFilterBar.module.css";

const HEALTH_OPTIONS: { id: HealthSegment; label: string }[] = [
  { id: "all", label: "All" },
  { id: "at-risk", label: "At Risk (<40)" },
  { id: "warning", label: "Warning (40–69)" },
  { id: "healthy", label: "Healthy (70+)" },
];

const PLAN_OPTIONS: { id: AccountPlan; label: string }[] = [
  { id: "free", label: "Free" },
  { id: "pro", label: "Pro" },
  { id: "enterprise", label: "Enterprise" },
];

type SegmentFilterBarProps = {
  health: HealthSegment;
  plans: AccountPlan[];
  onHealthChange: (health: HealthSegment) => void;
  onPlanToggle: (plan: AccountPlan) => void;
};

/** Composable quick-filter pills for health band and plan tier. */
export function SegmentFilterBar({
  health,
  plans,
  onHealthChange,
  onPlanToggle,
}: SegmentFilterBarProps): ReactElement {
  return (
    <div className={styles.bar}>
      <div className={styles.pills} role="group" aria-label="Filter by health">
        {HEALTH_OPTIONS.map((option) => {
          const active = health === option.id;
          return (
            <button
              key={option.id}
              type="button"
              className={active ? `${styles.pill} ${styles.pillActive}` : styles.pill}
              aria-pressed={active}
              onClick={() => onHealthChange(option.id)}
            >
              {option.label}
            </button>
          );
        })}
      </div>

      <div className={styles.pills} role="group" aria-label="Filter by plan">
        {PLAN_OPTIONS.map((option) => {
          const active = plans.includes(option.id);
          return (
            <button
              key={option.id}
              type="button"
              className={active ? `${styles.pill} ${styles.pillActive}` : styles.pill}
              aria-pressed={active}
              onClick={() => onPlanToggle(option.id)}
            >
              {option.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
