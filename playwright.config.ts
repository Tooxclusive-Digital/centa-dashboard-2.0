import { defineConfig, devices } from "@playwright/test";

/**
 * Browser checks against a production build, with every API call answered
 * from e2e/fixtures (no backend needed). Run `npm run build` first, then
 * `npm run test:e2e`. See e2e/README.md.
 */
const PORT = Number(process.env.E2E_PORT ?? 3200);

export default defineConfig({
  testDir: "e2e",
  outputDir: "e2e/.results",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["github"], ["list"]] : "list",
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: "retain-on-failure",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: `npx next start -p ${PORT}`,
    url: `http://localhost:${PORT}/login`,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
    env: {
      // The browser's session is a fixture; these only keep the server happy.
      AUTH_SECRET: "e2e-only-secret",
      NEXTAUTH_SECRET: "e2e-only-secret",
      NEXTAUTH_URL: `http://localhost:${PORT}`,
      AUTH_TRUST_HOST: "true",
      LOGTAIL_SOURCE_TOKEN: "",
    },
  },
});
