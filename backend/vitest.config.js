import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    setupFiles: ["./tests/setup.js"],
    fileParallelism: false, // all files share one MongoDB database
    testTimeout: 20000,
    hookTimeout: 30000,
  },
});
