import { defineConfig, devices } from "@playwright/test";

const URL_TES = "http://localhost:4173";
// Headless baru bisa memakai GPU, jauh lebih ringan daripada render lewat CPU.
const chromium = { channel: "chromium", launchOptions: { args: ["--enable-gpu", "--ignore-gpu-blocklist"] } };

export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: true,
  workers: 2,
  timeout: 30_000,
  expect: { timeout: 10_000 },
  reporter: "line",
  use: { baseURL: URL_TES, screenshot: "only-on-failure" },
  projects: [
    { name: "android", testIgnore: /berdua|[\\/]foto[^\\/]*$/, use: { ...devices["Pixel 7"], ...chromium } },
    { name: "iphone", use: { ...devices["iPhone 14"] } },
    { name: "laptop", use: { ...devices["Desktop Chrome"], ...chromium } },
  ],
  // Mode "uji" sama dengan production, ditambah simulasi delay dan koneksi putus.
  webServer: {
    command: "npx vite build --mode uji && npx vite preview --port 4173 --strictPort",
    url: URL_TES, reuseExistingServer: process.env.PAKAI_SERVER === "1", timeout: 120_000,
  },
});
