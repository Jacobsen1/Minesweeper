import { defineConfig, devices } from "@playwright/test"

const PORT = 5002
const isCI = !!process.env.CI
const viewport = { width: 1600, height: 1000 }
const TOUCH_TESTS = /touch\.spec\.ts/

/**
 * UI tests run against the production build served by `vite preview`.
 * The highscore API (http://localhost:3001) is mocked per test, see tests/fixtures.ts.
 */
export default defineConfig({
  testDir: "./tests",
  fullyParallel: true,
  forbidOnly: isCI,
  retries: isCI ? 2 : 0,
  workers: isCI ? 2 : undefined,
  reporter: isCI ? [["github"], ["html", { open: "never" }]] : [["list"], ["html", { open: "never" }]],
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: "on-first-retry",
    screenshot: "only-on-failure",
    video: "retain-on-failure",
  },
  projects: [
    { name: "chromium", use: { ...devices["Desktop Chrome"], viewport }, testIgnore: TOUCH_TESTS },
    { name: "firefox", use: { ...devices["Desktop Firefox"], viewport }, testIgnore: TOUCH_TESTS },
    // A phone with touch, 390 px wide like most current phones. Chromium, because the
    // touch tests drive real touch gestures through CDP.
    {
      name: "phone",
      use: { ...devices["Pixel 7"], viewport: { width: 390, height: 844 } },
      testMatch: TOUCH_TESTS,
    },
  ],
  webServer: {
    command: "npm run build && npm run preview",
    url: `http://localhost:${PORT}`,
    reuseExistingServer: !isCI,
    timeout: 180_000,
  },
})
