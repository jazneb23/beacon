"use client";

import type { Alert } from "@beacon/shared";
import { useEffect, useState } from "react";

import { fetchAlerts } from "../lib/api";

const REFRESH_MS = 3000;

export type AlertsData = {
  alerts: Alert[];
  loading: boolean;
  error: string | null;
};

/** Poll low-score alerts on an interval; fails silently for the banner. */
export function useAlerts(): AlertsData {
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    const load = async (isInitial: boolean) => {
      try {
        const next = await fetchAlerts();
        if (cancelled) {
          return;
        }
        setAlerts(next);
        setError(null);
      } catch (loadError) {
        if (cancelled) {
          return;
        }
        setError(
          loadError instanceof Error ? loadError.message : "Failed to load alerts",
        );
      } finally {
        if (!cancelled && isInitial) {
          setLoading(false);
        }
      }
    };

    void load(true);
    const intervalId = setInterval(() => {
      void load(false);
    }, REFRESH_MS);

    return () => {
      cancelled = true;
      clearInterval(intervalId);
    };
  }, []);

  return { alerts, loading, error };
}
