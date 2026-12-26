import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "test/page",
  fullyParallel: true,
  workers: 2,
  use: { baseURL: "http://127.0.0.1:4173", channel: "chrome", launchOptions: { args: ["--use-angle=metal"] } },
  projects: [
    { name: "desktop", use: { viewport: { width: 1440, height: 900 } } },
    { name: "phone", use: { viewport: devices["iPhone 15"].viewport, hasTouch: true } },
  ],
  webServer: { command: "npx vite build && npx vite preview --host 127.0.0.1 --port 4173 --strictPort", url: "http://127.0.0.1:4173" },
});
