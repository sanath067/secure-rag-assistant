import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["tests/**/*.test.ts"],
    hookTimeout: 60_000,
    // Tests use a throwaway in-memory database and never call the real API.
    env: {
      AI_MODE: "offline",
      DATABASE_URL: "",
      PGLITE_DIR: "memory://",
      JWT_SECRET: "test-secret-that-is-at-least-32-characters",
    },
  },
});
