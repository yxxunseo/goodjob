import path from "node:path";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: {
    alias: { "@": path.resolve("src") },
  },
  test: {
    include: ["tests/unit/**/*.test.ts"],
    env: {
      DATABASE_URL: "postgresql://goodjob:goodjob@127.0.0.1:5433/goodjob_test",
      MAX_UPLOAD_MB: "10",
    },
  },
});
