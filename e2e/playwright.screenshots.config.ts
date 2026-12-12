import { defineConfig } from "@playwright/test";
import base, { backendServer, frontendServer } from "./playwright.config";

// Takes the documentation screenshots of the demo. It is not part of the test suite.
export default defineConfig({
  ...base,
  testDir: "./screenshots",
  testMatch: /shots\.spec\.ts/,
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
  webServer: [
    { ...backendServer, env: { ...backendServer.env, DEMO_ENABLED: "true" } },
    frontendServer,
  ],
  projects: [
    { name: "light", use: { colorScheme: "light" } },
    { name: "dark", use: { colorScheme: "dark" } },
  ],
});
