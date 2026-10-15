import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { LiveHealthBoard } from "./LiveHealthBoard";

vi.mock("../../lib/api", () => ({
  fetchAccounts: vi.fn(),
  fetchScores: vi.fn(),
  fetchAlerts: vi.fn(),
}));

const replace = vi.fn();
let searchParams = new URLSearchParams();

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace }),
  usePathname: () => "/",
  useSearchParams: () => searchParams,
}));

vi.mock("next/link", () => ({
  default: ({
    href,
    children,
    ...props
  }: {
    href: string;
    children: ReactNode;
  }) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

import { fetchAccounts, fetchAlerts, fetchScores } from "../../lib/api";

const troubledScore = {
  accountId: "acct-northwind",
  score: 35,
  trend: "down" as const,
  drivers: [{ label: "Support volume", weight: 0.4, direction: "negative" as const }],
  updatedAt: "2026-06-20T12:00:00Z",
};

const troubledAccount = {
  id: "acct-northwind",
  name: "Northwind Analytics",
  plan: "enterprise" as const,
  latestScore: troubledScore,
};

const lowScoreAlert = {
  kind: "low_score" as const,
  accountId: "acct-northwind",
  accountName: "Northwind Analytics",
  score: 35,
  trend: "down" as const,
  threshold: 40,
};

const healthyScore = {
  accountId: "acct-evergreen",
  score: 88,
  trend: "up" as const,
  drivers: [],
  updatedAt: "2026-06-20T12:00:00Z",
};

const healthyAccount = {
  id: "acct-evergreen",
  name: "Evergreen Co",
  plan: "free" as const,
  latestScore: healthyScore,
};

beforeEach(() => {
  replace.mockClear();
  searchParams = new URLSearchParams();
  vi.mocked(fetchAccounts).mockResolvedValue([troubledAccount]);
  vi.mocked(fetchScores).mockResolvedValue([troubledScore]);
  vi.mocked(fetchAlerts).mockResolvedValue([lowScoreAlert]);
});

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  vi.useRealTimers();
});

describe("LiveHealthBoard (focus worklist)", () => {
  it("lists troubled accounts with a recommended action", async () => {
    render(<LiveHealthBoard />);

    await waitFor(() => {
      expect(
        screen.getByRole("heading", { name: "Northwind Analytics" }),
      ).toBeInTheDocument();
    });

    expect(screen.getByText("1 account need attention right now")).toBeInTheDocument();
    expect(screen.getByText("Draft outreach")).toBeInTheDocument();
    expect(fetchAccounts).toHaveBeenCalled();
    expect(fetchScores).toHaveBeenCalled();
  });

  it("shows the at-risk alert banner for accounts below the threshold", async () => {
    render(<LiveHealthBoard />);

    await waitFor(() => {
      expect(screen.getByText("1 account below 40")).toBeInTheDocument();
    });
    expect(fetchAlerts).toHaveBeenCalled();
  });

  it("shows an all-clear state when every account is healthy", async () => {
    vi.mocked(fetchAccounts).mockResolvedValue([
      { ...troubledAccount, latestScore: { ...troubledScore, score: 82, trend: "up" } },
    ]);
    vi.mocked(fetchScores).mockResolvedValue([{ ...troubledScore, score: 82, trend: "up" }]);

    render(<LiveHealthBoard />);

    await waitFor(() => {
      expect(screen.getByRole("heading", { name: "All clear" })).toBeInTheDocument();
    });
  });

  it("shows an error state when fetching fails", async () => {
    vi.mocked(fetchAccounts).mockRejectedValue(new Error("Network down"));

    render(<LiveHealthBoard />);

    await waitFor(() => {
      expect(screen.getByText("Network down")).toBeInTheDocument();
    });
  });

  it("shows a filtered segment view with a dynamic count from the URL", async () => {
    searchParams = new URLSearchParams("health=healthy");
    vi.mocked(fetchAccounts).mockResolvedValue([troubledAccount, healthyAccount]);
    vi.mocked(fetchScores).mockResolvedValue([troubledScore, healthyScore]);

    render(<LiveHealthBoard />);

    await waitFor(() => {
      expect(screen.getByText("Showing 1 of 2 accounts")).toBeInTheDocument();
    });
    expect(screen.getByRole("heading", { name: "Evergreen Co" })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Northwind Analytics" })).not.toBeInTheDocument();
  });

  it("updates the URL when a plan pill is toggled", async () => {
    render(<LiveHealthBoard />);

    await waitFor(() => {
      expect(screen.getByRole("group", { name: "Filter by plan" })).toBeInTheDocument();
    });

    fireEvent.click(screen.getByRole("button", { name: "Enterprise" }));
    expect(replace).toHaveBeenCalledWith("/?plan=enterprise", { scroll: false });
  });
});
