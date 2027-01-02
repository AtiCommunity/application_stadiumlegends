import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [react()],
  server: { proxy: { "/api": "http://localhost:3000" } },
  // Names for the sizes of screens: see the top of styles.css.
  css: { transformer: "lightningcss", lightningcss: { drafts: { customMedia: true } } },
  // No "data:" file: the content policy would refuse it.
  build: { assetsInlineLimit: 0 },
  test: {
    environment: "jsdom",
    include: ["test/**/*.test.{ts,tsx}"],
    setupFiles: ["test/setup.ts"],
    restoreMocks: true,
  },
});
