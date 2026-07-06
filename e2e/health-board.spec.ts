import { expect, test } from "@playwright/test";

import { gotoBoard, isApiPath } from "./fixtures";

test.describe("Health Board (focus worklist)", () => {
  test("lists troubled accounts and opens an account on click", async ({ page }) => {
    await gotoBoard(page);

    await expect(page.getByText(/need attention right now/)).toBeVisible();

    const reviewLinks = page.getByRole("link", { name: /^Review .+/ });
    await expect(reviewLinks.first()).toBeVisible();

    await reviewLinks.first().click();
    await expect(page).toHaveURL(/\/accounts\/.+/);
  });

  test("shows the at-risk alert banner when accounts are below the threshold", async ({
    page,
  }) => {
    await page.route(isApiPath("/alerts"), (route) =>
      route.fulfill({
        json: {
          data: [
            {
              kind: "low_score",
              accountId: "acct-freshstart",
              accountName: "FreshStart Coaching",
              score: 18,
              trend: "down",
              threshold: 40,
            },
          ],
        },
      }),
    );

    await gotoBoard(page);

    const banner = page.getByRole("alert").filter({ hasText: "below 40" });
    await expect(banner).toContainText("1 account below 40");
    const accountLink = banner.getByRole("link", { name: /FreshStart Coaching/ });
    await expect(accountLink).toBeVisible();
    await expect(accountLink).toContainText("18");
  });

  test("does not render the signals feed on the home page", async ({ page }) => {
    await gotoBoard(page);
    await expect(page.getByRole("heading", { name: "Live Signals" })).toHaveCount(0);
  });

  test("shows the all-clear state when nothing needs attention", async ({ page }) => {
    // Force an empty portfolio so the worklist resolves to the all-clear state.
    await page.route(isApiPath("/accounts"), (route) =>
      route.fulfill({ json: { data: [] } }),
    );
    await page.route(isApiPath("/scores"), (route) =>
      route.fulfill({ json: { data: [] } }),
    );

    await page.goto("/");
    await expect(page.getByRole("heading", { name: "All clear" })).toBeVisible();
  });
});

test.describe("Health Board segments", () => {
  const account = (id: string, name: string, plan: string, score: number) => ({
    id,
    name,
    plan,
    latestScore: { accountId: id, score, trend: "flat", drivers: [], updatedAt: "2026-06-28T12:00:00.000Z" },
  });

  const score = (id: string, value: number) => ({
    accountId: id,
    score: value,
    trend: "flat",
    drivers: [],
    updatedAt: "2026-06-28T12:00:00.000Z",
  });

  // A fixed three-account portfolio so segment counts are deterministic.
  const seedPortfolio = async (page: import("@playwright/test").Page) => {
    const accounts = [
      account("acct-a", "Atlas Enterprise", "enterprise", 20),
      account("acct-b", "Beacon Enterprise", "enterprise", 90),
      account("acct-c", "Cobalt Free", "free", 25),
    ];
    const scores = [score("acct-a", 20), score("acct-b", 90), score("acct-c", 25)];
    await page.route(isApiPath("/accounts"), (route) => route.fulfill({ json: { data: accounts } }));
    await page.route(isApiPath("/scores"), (route) => route.fulfill({ json: { data: scores } }));
    await page.route(isApiPath("/alerts"), (route) => route.fulfill({ json: { data: [] } }));
  };

  test("composes health and plan pills, updating the URL and count", async ({ page }) => {
    await seedPortfolio(page);
    await page.goto("/");

    await page.getByRole("group", { name: "Filter by health" }).getByRole("button", { name: "At Risk (<40)" }).click();
    await expect(page).toHaveURL(/health=at-risk/);

    await page.getByRole("group", { name: "Filter by plan" }).getByRole("button", { name: "Enterprise" }).click();
    await expect(page).toHaveURL(/health=at-risk/);
    await expect(page).toHaveURL(/plan=enterprise/);
    await expect(page.getByText("Showing 1 of 3 accounts")).toBeVisible();
    await expect(page.getByRole("heading", { name: "Atlas Enterprise" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Cobalt Free" })).toHaveCount(0);
  });

  test("renders a shared filtered URL and clears filters via chips", async ({ page }) => {
    await seedPortfolio(page);
    await page.goto("/?health=at-risk&plan=enterprise");

    await expect(page.getByText("Showing 1 of 3 accounts")).toBeVisible();
    await expect(
      page.getByRole("group", { name: "Filter by health" }).getByRole("button", { name: "At Risk (<40)" }),
    ).toHaveAttribute("aria-pressed", "true");

    const chips = page.getByLabel("Active filters");
    await expect(chips.getByText("At Risk (<40)")).toBeVisible();
    await expect(chips.getByText("Enterprise")).toBeVisible();

    await page.getByRole("button", { name: "Clear all" }).click();
    await expect(page).toHaveURL(/\/$/);
    await expect(page.getByText(/need attention right now/)).toBeVisible();
  });
});
