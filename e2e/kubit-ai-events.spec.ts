import { expect, test } from "@playwright/test";

// Kubit event-firing harness. Drives real AI actions to emit behavior events
// (summary_generated / next_action_generated) plus the corresponding agent
// `chat` spans from apps/ai. Each action makes a REAL Anthropic call, so this
// is excluded from the default suite (see testIgnore in playwright.config.ts)
// and run only via `pnpm test:e2e:kubit` (playwright.kubit.config.ts), which
// points at the web app on :3003 where KUBIT_API_KEY is loaded.

const ACCOUNTS = [
  { id: "acct-northwind", name: "Northwind Analytics" },
  { id: "acct-brightpath", name: "Brightpath Health" },
  { id: "acct-cloudnine", name: "Cloudnine" },
  { id: "acct-greenleaf", name: "Greenleaf" },
];

test.describe("Kubit AI event generation", () => {
  test.describe.configure({ mode: "parallel", timeout: 90_000 });

  for (const account of ACCOUNTS) {
    test(`generates summary + outreach for ${account.id}`, async ({ page }) => {
      await page.goto(`/accounts/${account.id}`);
      // account_viewed + page_view fire on load. Wait on the AI action button
      // (unambiguous, unlike the two h1s the detail header can render).
      const summaryButton = page
        .getByRole("button", { name: "Generate AI Summary" })
        .first();
      await expect(summaryButton).toBeVisible({ timeout: 15_000 });

      // summary_generated (+ apps/ai chat span)
      await summaryButton.click();
      await expect(page.getByText(/Summary generated/)).toBeVisible({
        timeout: 45_000,
      });

      // next_action_generated (+ apps/ai chat span)
      await page
        .getByRole("button", { name: "Draft Outreach", exact: true })
        .first()
        .click();
      await expect(page.getByText(/Outreach drafted/)).toBeVisible({
        timeout: 45_000,
      });
    });
  }
});
