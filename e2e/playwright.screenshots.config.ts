import { defineConfig } from "@playwright/test";
import base from "./playwright.config";

// Takes the documentation screenshots. It reuses the servers of the normal
// configuration and is not part of the test suite.
export default defineConfig({
  ...base,
  testDir: "./screenshots",
  testMatch: /shots\.spec\.ts/,
  globalSetup: "./screenshots/seed.ts",
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: "list",
  use: {
    ...base.use,
    viewport: { width: 1280, height: 800 },
    deviceScaleFactor: 1,
    trace: "off",
    screenshot: "off",
  },
  projects: [
    { name: "light", use: { colorScheme: "light" } },
    { name: "dark", use: { colorScheme: "dark" } },
  ],
});
