import { defineConfig } from "vitest/config";
import { importAliases } from './config/import-aliases.mjs';

export default defineConfig({
  test: {
    environment: "jsdom",
  },
  resolve: {
    alias: importAliases,
  },
});
