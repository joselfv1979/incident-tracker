import { defineConfig } from "@playwright/test";
import base, { backendServer, frontendServer } from "./playwright.config";

// The same environment, with the backend in demo mode. The demo data is created when the
// backend starts, and the backend does not answer the health check until it is ready.
export default defineConfig({
  ...base,
  testDir: "./demo",
  fullyParallel: false,
  workers: 1,
  webServer: [
    { ...backendServer, env: { ...backendServer.env, DEMO_ENABLED: "true" } },
    frontendServer,
  ],
});
