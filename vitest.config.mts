import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

// Unit tests for the main site (npm test). The browser tests are separate: npm run test:e2e.
export default defineConfig({
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
      // Next resolves "server-only" itself; outside Next it's an empty module.
      "server-only": fileURLToPath(new URL("./tests/server-only-stub.ts", import.meta.url)),
    },
  },
  test: { include: ["tests/**/*.test.ts"], testTimeout: 30_000 },
});
