/** Tests in real browsers, against the built site served by the real server. */
import { defineConfig, devices } from "@playwright/test";

const executablePath = process.env["E2E_CHROMIUM_PATH"];

const ENGINES = {
  // E2E_CHROMIUM_PATH: an installed Chromium, when Playwright's own cannot be downloaded.
  chromium: { ...devices["Desktop Chrome"], launchOptions: executablePath ? { executablePath } : {} },
  firefox: devices["Desktop Firefox"],
  webkit: devices["Desktop Safari"],
};

const wanted = (process.env["E2E_BROWSERS"] ?? "chromium,firefox,webkit").split(",").map((name) => name.trim());

export default defineConfig({
  testDir: "e2e",
  testMatch: "*.spec.ts",
  outputDir: "test-results",
  reporter: [["list"]],
  forbidOnly: true,
  use: { baseURL: "http://127.0.0.1:4173", locale: "en-US" },
  projects: wanted.map((name) => {
    const engine = ENGINES[name as keyof typeof ENGINES];
    if (!engine) throw new Error(`unknown browser in E2E_BROWSERS: ${name}`);
    return { name, use: engine };
  }),
  webServer: { command: "node e2e/serve.ts", url: "http://127.0.0.1:4173/", reuseExistingServer: false },
});
