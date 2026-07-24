import { defineConfig, devices } from "@playwright/test";

// TEMPORARY config for firing Kubit events locally. Points at the Beacon web
// dev server on :3003 (port 3000 is taken by another local app) so the real
// Beacon UI is exercised and events flow to the Kubit workspaces.
const WEB_URL = "http://localhost:3003";
const API_URL = "http://localhost:3001";

export default defineConfig({
  testDir: "./e2e",
  globalSetup: "./e2e/global-setup.ts",
  fullyParallel: true,
  workers: 4,
  reporter: "list",
  timeout: 90_000,
  use: {
    baseURL: WEB_URL,
    viewport: { width: 1280, height: 720 },
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: [
    {
      command: "pnpm --filter @beacon/api dev",
      url: `${API_URL}/healthz`,
      reuseExistingServer: true,
      timeout: 60_000,
    },
    {
      command: "pnpm --filter @beacon/web exec next dev -p 3003",
      url: WEB_URL,
      reuseExistingServer: true,
      timeout: 120_000,
    },
  ],
});
