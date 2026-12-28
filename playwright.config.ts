import { defineConfig, devices } from "@playwright/test";

const PREVIEW = "http://localhost:4173";
export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: true,
  workers: 3,
  timeout: 45_000,
  reporter: "line",
  use: { baseURL: PREVIEW, trace: "retain-on-failure" },
  projects: [
    { name: "android", use: { ...devices["Pixel 7"] } },
    { name: "iphone", use: { ...devices["iPhone 14"] } },
    { name: "laptop", use: { ...devices["Desktop Chrome"] } },
  ],
  webServer: { command: "npx vite build && npx vite preview --port 4173 --strictPort", url: PREVIEW, reuseExistingServer: false, timeout: 120_000 },
});
