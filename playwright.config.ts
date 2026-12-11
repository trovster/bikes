import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "./tests/browser",
  timeout: 30_000,
  fullyParallel: false,
  workers: 1,
  reporter: "list",
  use: {
    baseURL:
      process.env.BIKES_BASE_URL ||
      (process.env.CI
        ? "http://127.0.0.1:5197"
        : "https://bikes.trovster.test"),
    browserName: "chromium",
    channel: process.env.CI ? undefined : "chrome",
    ignoreHTTPSErrors: !process.env.CI,
    viewport: { width: 1440, height: 1000 },
    launchOptions: {
      args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
    },
    screenshot: "only-on-failure",
  },
  webServer: process.env.CI
    ? {
        command: "npm run preview",
        url: "http://127.0.0.1:5197",
        reuseExistingServer: false,
      }
    : undefined,
});
