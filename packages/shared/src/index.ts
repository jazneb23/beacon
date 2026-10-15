export type ScoreDriver = {
  label: string;
  weight: number;
  direction: "positive" | "negative";
};

export type HealthScore = {
  accountId: string;
  score: number;
  trend: "up" | "down" | "flat";
  drivers: ScoreDriver[];
  updatedAt: string;
};

export type Account = {
  id: string;
  name: string;
  plan: "free" | "pro" | "enterprise";
};

export type AccountDetail = {
  account: Account;
  scoreHistory: HealthScore[];
  drivers: ScoreDriver[];
};

export type SignalEvent = {
  accountId: string;
  type: "usage" | "support" | "billing" | "login";
  value: number;
  at: string;
};

export type SignalFeedItem = SignalEvent & {
  id: number;
  accountName: string;
};

export type AccountSummary = {
  summary: string;
};

export type NextAction = {
  action: string;
  message: string;
};

/** Score cutoff for the at-risk (red) health band. */
export const AT_RISK_THRESHOLD = 40;

export type AlertKind = "low_score";

/** Dashboard/API alert for an account that crossed a health threshold. */
export type Alert = {
  kind: AlertKind;
  accountId: string;
  accountName: string;
  score: number;
  trend: HealthScore["trend"];
  threshold: number;
};

/** Maps each signal type to its scoring driver index. */
const SIGNAL_TYPE_INDEX: Record<SignalEvent["type"], number> = {
  usage: 0,
  login: 1,
  billing: 2,
  support: 3,
};

/** Driver weights must sum to 1.0; higher weight = more influence on final score. */
const SCORE_DRIVERS: ScoreDriver[] = [
  { label: "Product usage", weight: 0.35, direction: "positive" },
  { label: "Login activity", weight: 0.25, direction: "positive" },
  { label: "Billing health", weight: 0.25, direction: "positive" },
  // Support tickets hurt health — more volume lowers the score.
  { label: "Support volume", weight: 0.15, direction: "negative" },
];

/** Clamp a raw signal value (0–100 scale) to a 0–1 ratio. */
function normalize(value: number): number {
  return Math.min(Math.max(value / 100, 0), 1);
}

/** Average event values for a single signal type. */
function averageByType(
  events: SignalEvent[],
  type: SignalEvent["type"],
): number | null {
  const matching = events.filter((event) => event.type === type);
  if (matching.length === 0) {
    return null;
  }
  const total = matching.reduce((sum, event) => sum + event.value, 0);
  return total / matching.length;
}

/** Convert a driver's average signal into a 0–100 contribution. */
function driverContribution(avg: number, driver: ScoreDriver): number {
  const ratio = normalize(avg);
  return driver.direction === "positive" ? ratio * 100 : (1 - ratio) * 100;
}

/** Weighted sum of driver contributions, re-normalized when some types are missing. */
function scoreFromEvents(events: SignalEvent[]): number {
  let weightedSum = 0;
  let totalWeight = 0;

  for (let i = 0; i < SCORE_DRIVERS.length; i++) {
    const driver = SCORE_DRIVERS[i];
    const signalType = (Object.keys(SIGNAL_TYPE_INDEX) as SignalEvent["type"][]).find(
      (type) => SIGNAL_TYPE_INDEX[type] === i,
    );
    if (!driver || !signalType) {
      continue;
    }

    const avg = averageByType(events, signalType);
    if (avg === null) {
      continue;
    }

    weightedSum += driverContribution(avg, driver) * driver.weight;
    totalWeight += driver.weight;
  }

  if (totalWeight === 0) {
    return 50;
  }

  return Math.round(weightedSum / totalWeight);
}

/** Compare older vs newer event halves to detect score movement. */
function computeTrend(events: SignalEvent[]): HealthScore["trend"] {
  if (events.length < 2) {
    return "flat";
  }

  const sorted = [...events].sort(
    (a, b) => new Date(a.at).getTime() - new Date(b.at).getTime(),
  );
  const midpoint = Math.floor(sorted.length / 2);
  const older = sorted.slice(0, midpoint);
  const newer = sorted.slice(midpoint);

  const olderScore = scoreFromEvents(older);
  const newerScore = scoreFromEvents(newer);
  const delta = newerScore - olderScore;

  if (delta >= 5) {
    return "up";
  }
  if (delta <= -5) {
    return "down";
  }
  return "flat";
}

/** Turn raw signal events into an explainable 0–100 health score. */
export function computeScore(events: SignalEvent[]): HealthScore {
  const accountId = events[0]?.accountId ?? "unknown";
  const latestAt = events.reduce<string | null>((latest, event) => {
    if (latest === null || event.at > latest) {
      return event.at;
    }
    return latest;
  }, null);

  return {
    accountId,
    score: scoreFromEvents(events),
    trend: computeTrend(events),
    drivers: SCORE_DRIVERS,
    updatedAt: latestAt ?? new Date().toISOString(),
  };
}

/** Build low-score alerts from accounts with a latest score snapshot. */
export function buildLowScoreAlerts(
  accounts: Array<Account & { latestScore: HealthScore | null }>,
  threshold = AT_RISK_THRESHOLD,
): Alert[] {
  return accounts
    .filter(
      (account): account is Account & { latestScore: HealthScore } =>
        account.latestScore !== null && account.latestScore.score < threshold,
    )
    .sort((a, b) => a.latestScore.score - b.latestScore.score)
    .map((account) => ({
      kind: "low_score",
      accountId: account.id,
      accountName: account.name,
      score: account.latestScore.score,
      trend: account.latestScore.trend,
      threshold,
    }));
}

/** Score at or above which an account is considered healthy (green band). */
export const HEALTHY_THRESHOLD = 70;

export type AccountPlan = Account["plan"];

/** A troubled or healthy score band, plus "all" for no health restriction. */
export type HealthSegment = "all" | "at-risk" | "warning" | "healthy";

/** Composable segment filters applied to the account portfolio. */
export type AccountSegmentFilters = {
  health: HealthSegment;
  plans: AccountPlan[];
};

/** Empty filter state: show everything (restores the default worklist). */
export const DEFAULT_SEGMENT_FILTERS: AccountSegmentFilters = {
  health: "all",
  plans: [],
};

const HEALTH_SEGMENTS: HealthSegment[] = ["all", "at-risk", "warning", "healthy"];
const ACCOUNT_PLANS: AccountPlan[] = ["free", "pro", "enterprise"];

/** Map a 0–100 score to its health segment (never returns "all"). */
export function getHealthSegment(score: number): Exclude<HealthSegment, "all"> {
  if (score < AT_RISK_THRESHOLD) {
    return "at-risk";
  }
  if (score < HEALTHY_THRESHOLD) {
    return "warning";
  }
  return "healthy";
}

/** True when an account and its score pass every active filter dimension (AND). */
export function matchesSegmentFilters(
  account: Account,
  score: HealthScore | null,
  filters: AccountSegmentFilters,
): boolean {
  if (filters.plans.length > 0 && !filters.plans.includes(account.plan)) {
    return false;
  }
  if (filters.health !== "all") {
    if (!score || getHealthSegment(score.score) !== filters.health) {
      return false;
    }
  }
  return true;
}

type RawSegmentParams = {
  health?: string | null;
  plan?: string | null;
};

/** Parse and validate URL query params into segment filters; unknown values are ignored. */
export function parseSegmentSearchParams(params: RawSegmentParams): AccountSegmentFilters {
  const health = HEALTH_SEGMENTS.includes(params.health as HealthSegment)
    ? (params.health as HealthSegment)
    : "all";
  const requested = (params.plan ?? "")
    .split(",")
    .map((value) => value.trim());
  // Keep canonical order and drop duplicates/unknown plans.
  const plans = ACCOUNT_PLANS.filter((plan) => requested.includes(plan));
  return { health, plans };
}

/** Serialize filters into URL query params, omitting defaults. */
export function segmentFiltersToSearchParams(
  filters: AccountSegmentFilters,
): Record<string, string> {
  const params: Record<string, string> = {};
  if (filters.health !== "all") {
    params.health = filters.health;
  }
  if (filters.plans.length > 0) {
    params.plan = filters.plans.join(",");
  }
  return params;
}

/** True when no filters are active, so the default worklist should be shown. */
export function isDefaultSegmentView(filters: AccountSegmentFilters): boolean {
  return filters.health === "all" && filters.plans.length === 0;
}

/** A dismissible chip describing one active filter dimension. */
export type SegmentChip = {
  key: string;
  label: string;
  dimension: "health" | "plan";
  value: string;
};

const HEALTH_CHIP_LABEL: Record<Exclude<HealthSegment, "all">, string> = {
  "at-risk": "At Risk (<40)",
  warning: "Warning (40–69)",
  healthy: "Healthy (70+)",
};

const PLAN_CHIP_LABEL: Record<AccountPlan, string> = {
  free: "Free",
  pro: "Pro",
  enterprise: "Enterprise",
};

/** Build dismissible chip descriptors for the currently active filters. */
export function getActiveSegmentChips(filters: AccountSegmentFilters): SegmentChip[] {
  const chips: SegmentChip[] = [];
  if (filters.health !== "all") {
    chips.push({
      key: `health-${filters.health}`,
      label: HEALTH_CHIP_LABEL[filters.health],
      dimension: "health",
      value: filters.health,
    });
  }
  for (const plan of filters.plans) {
    chips.push({
      key: `plan-${plan}`,
      label: PLAN_CHIP_LABEL[plan],
      dimension: "plan",
      value: plan,
    });
  }
  return chips;
}
