"use client";

import type { SegmentChip } from "@beacon/shared";
import { X } from "lucide-react";
import type { ReactElement } from "react";

import styles from "./ActiveFilterChips.module.css";

type ActiveFilterChipsProps = {
  chips: SegmentChip[];
  onRemove: (chip: SegmentChip) => void;
  onClearAll: () => void;
};

/** Dismissible chips for the active filters, with a "Clear all" reset. */
export function ActiveFilterChips({
  chips,
  onRemove,
  onClearAll,
}: ActiveFilterChipsProps): ReactElement | null {
  if (chips.length === 0) {
    return null;
  }

  return (
    <div className={styles.row} aria-label="Active filters">
      {chips.map((chip) => (
        <button
          key={chip.key}
          type="button"
          className={styles.chip}
          onClick={() => onRemove(chip)}
          aria-label={`Remove ${chip.label} filter`}
        >
          <span>{chip.label}</span>
          <X size={14} aria-hidden />
        </button>
      ))}
      <button type="button" className={styles.clearAll} onClick={onClearAll}>
        Clear all
      </button>
    </div>
  );
}
