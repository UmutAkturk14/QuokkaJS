import { defineConfig } from "vitest/config";
import { importAliases } from './config/import-aliases.mjs';

export default defineConfig({
  test: {
    environment: "jsdom",
    setupFiles: ["./tests/setup.ts"],
    coverage: {
      provider: "v8",
      include: ["src/**/*.ts"],
      exclude: ["src/**/*.d.ts"],
      reporter: ["text", "html", "json-summary", "lcov"],
      reportOnFailure: true,
      thresholds: {
        statements: 96, lines: 96, functions: 95, branches: 92,
        "src/modules/{utilities,storage}/*.ts": { statements: 97, lines: 97, functions: 95, branches: 95 },
        "src/modules/{geometry,chrono}/*.ts": { statements: 98, lines: 98, functions: 98, branches: 89 },
        "src/utils/animations/*.ts": { statements: 98, lines: 98, functions: 98, branches: 84 },
        "src/modules/core/core.ts": { statements: 89, lines: 89, functions: 83, branches: 90 },
      },
      reportsDirectory: "./coverage",
    },
  },
  resolve: {
    alias: importAliases,
  },
});
