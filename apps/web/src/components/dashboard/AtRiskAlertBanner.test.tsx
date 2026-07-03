import type { Alert } from "@beacon/shared";
import { cleanup, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { AtRiskAlertBanner } from "./AtRiskAlertBanner";

vi.mock("next/link", () => ({
  default: ({ href, children }: { href: string; children: ReactNode }) => (
    <a href={href}>{children}</a>
  ),
}));

const alerts: Alert[] = [
  {
    kind: "low_score",
    accountId: "acct-freshstart",
    accountName: "FreshStart Coaching",
    score: 18,
    trend: "down",
    threshold: 40,
  },
  {
    kind: "low_score",
    accountId: "acct-summitpay",
    accountName: "SummitPay",
    score: 32,
    trend: "down",
    threshold: 40,
  },
];

afterEach(() => {
  cleanup();
});

describe("AtRiskAlertBanner", () => {
  it("lists at-risk accounts with links to their pages", () => {
    render(<AtRiskAlertBanner alerts={alerts} loading={false} />);

    expect(screen.getByText("2 accounts below 40")).toBeInTheDocument();

    const link = screen.getByRole("link", { name: /FreshStart Coaching/ });
    expect(link).toHaveAttribute("href", "/accounts/acct-freshstart");
    // The score renders through the shared HealthScoreBadge (with trend).
    expect(link).toHaveTextContent("18");
    expect(link.querySelector('[aria-label="Health score 18, trending down"]')).not.toBeNull();
  });

  it("renders nothing when there are no alerts", () => {
    const { container } = render(<AtRiskAlertBanner alerts={[]} loading={false} />);

    expect(container).toBeEmptyDOMElement();
  });

  it("renders nothing while loading", () => {
    const { container } = render(<AtRiskAlertBanner alerts={alerts} loading />);

    expect(container).toBeEmptyDOMElement();
  });
});
