"use client";

import { Inbox, ShieldCheck } from "lucide-react";
import { useMemo, type ReactElement } from "react";

import { useBoardData } from "../../hooks/useBoardData";
import { useSegmentFilters } from "../../hooks/useSegmentFilters";
import { filterRowsBySegment, sortRowsByUrgency } from "../../lib/segmentFilters";
import { buildWorklist, summarizeWorklist } from "../../lib/worklist";
import { EmptyState } from "../ui/EmptyState";
import { Skeleton } from "../ui/Skeleton";
import { ActiveFilterChips } from "./ActiveFilterChips";
import styles from "./FocusBoard.module.css";
import { SegmentFilterBar } from "./SegmentFilterBar";
import { SegmentRow } from "./SegmentRow";
import { WorklistRow } from "./WorklistRow";

const SKELETON_COUNT = 4;

/** Health Board: a prioritized worklist that can be sliced by health and plan segments. */
export function FocusBoard(): ReactElement {
  const { rows, loading, error, retry } = useBoardData();
  const { filters, chips, isDefault, setHealth, togglePlan, removeChip, clearAll } =
    useSegmentFilters();

  const worklist = useMemo(() => buildWorklist(rows), [rows]);
  const worklistSummary = useMemo(() => summarizeWorklist(worklist), [worklist]);
  const segmentRows = useMemo(
    () => sortRowsByUrgency(filterRowsBySegment(rows, filters)),
    [rows, filters],
  );

  const subtitle = loading
    ? "Scanning your portfolio..."
    : isDefault
      ? `${worklistSummary.total} account${worklistSummary.total === 1 ? "" : "s"} need attention right now`
      : `Showing ${segmentRows.length} of ${rows.length} account${rows.length === 1 ? "" : "s"}`;

  return (
    <section className={styles.page}>
      <header className={styles.header}>
        <p className={styles.subtitle}>{subtitle}</p>
        {!loading && !error && isDefault ? (
          <div className={styles.stats}>
            <span className={styles.statRed}>{worklistSummary.atRisk} at risk</span>
            <span className={styles.statAmber}>{worklistSummary.warning} warning</span>
          </div>
        ) : null}
      </header>

      <div className={styles.filters}>
        <SegmentFilterBar
          health={filters.health}
          plans={filters.plans}
          onHealthChange={setHealth}
          onPlanToggle={togglePlan}
        />
        <ActiveFilterChips chips={chips} onRemove={removeChip} onClearAll={clearAll} />
      </div>

      {loading ? (
        <div className={styles.list}>
          {Array.from({ length: SKELETON_COUNT }, (_, index) => (
            <div key={index} className={styles.skeletonRow}>
              <div className={styles.skeletonMain}>
                <Skeleton width="40%" height="1.1rem" />
                <Skeleton width="30%" height="0.85rem" />
              </div>
              <Skeleton width="96px" height="2.25rem" radius="var(--radius-md)" />
            </div>
          ))}
        </div>
      ) : error ? (
        <div className={styles.message}>
          <p className={styles.error}>{error}</p>
          <button type="button" className={styles.retryButton} onClick={retry}>
            Retry
          </button>
        </div>
      ) : isDefault ? (
        worklist.length === 0 ? (
          <EmptyState
            icon={ShieldCheck}
            title="All clear"
            subtitle="No accounts need attention right now. Healthy accounts live on the Accounts page."
          />
        ) : (
          <div className={styles.list}>
            {worklist.map((item, index) => (
              <WorklistRow key={item.row.account.id} item={item} index={index} />
            ))}
          </div>
        )
      ) : segmentRows.length === 0 ? (
        <EmptyState
          icon={Inbox}
          title="No accounts match these filters"
          subtitle="Try removing a filter to widen your view of the portfolio."
        />
      ) : (
        <div className={styles.list}>
          {segmentRows.map((row, index) => (
            <SegmentRow key={row.account.id} row={row} index={index} />
          ))}
        </div>
      )}
    </section>
  );
}
