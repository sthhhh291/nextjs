import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  // tsconfig.json leaves JSX for Next.js to compile; the tests need it done.
  oxc: { jsx: { runtime: "automatic" } },
  test: {
    include: ["tests/**/*.test.{ts,tsx}"],
    setupFiles: ["tests/setup.ts"],
    // A made-up address. Only the fake API answers it (see tests/fake-api.ts),
    // so a test can never reach real data.
    env: { API_ADDRESS: "http://fake-api.test" },
  },
});
