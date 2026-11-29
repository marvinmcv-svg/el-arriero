// E2E: npx playwright test --trace off   (unit tests: npm test)
// No server needed: tests/e2e/fixtures.js serves the repo from disk through request interception.
const { defineConfig, devices } = require("@playwright/test");
module.exports = defineConfig({
  testDir: "tests/e2e",
  timeout: 45000,
  fullyParallel: true,
  reporter: [["list"]],
  use: { baseURL: "http://site.local", trace: "off", locale: "es-BO", timezoneId: "America/La_Paz" },
  projects: [
    { name: "desktop", use: { viewport: { width: 1440, height: 900 } } },
    { name: "mobile", use: { ...devices["iPhone 13"], defaultBrowserType: "chromium" } },
  ],
});
