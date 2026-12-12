import { defineConfig, devices } from "@playwright/test";

const PORT = 3100;
const TEST_DATABASE_URL = "postgresql://goodjob:goodjob@127.0.0.1:5433/goodjob_test";
export const AUTH_FILE = "playwright/.auth/user.json";

export default defineConfig({
  testDir: "tests/e2e",
  globalSetup: "./tests/e2e/global-setup.ts",
  fullyParallel: false,
  workers: 1,
  reporter: [["list"]],
  outputDir: "test-results",
  use: {
    baseURL: `http://127.0.0.1:${PORT}`,
    trace: "retain-on-failure",
  },
  projects: [
    { name: "setup", testMatch: /auth\.setup\.ts/ },
    {
      name: "desktop",
      dependencies: ["setup"],
      use: { ...devices["Desktop Chrome"], viewport: { width: 1280, height: 800 }, storageState: AUTH_FILE },
    },
    {
      name: "mobile",
      dependencies: ["setup"],
      use: { ...devices["Desktop Chrome"], viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, storageState: AUTH_FILE },
    },
  ],
  webServer: {
    // 개발 서버보다 먼저 테스트 DB에 마이그레이션을 적용한다.
    command: `npx prisma migrate deploy && npx next dev -p ${PORT}`,
    url: `http://127.0.0.1:${PORT}`,
    reuseExistingServer: false,
    timeout: 120_000,
    env: {
      DATABASE_URL: TEST_DATABASE_URL,
      BETTER_AUTH_SECRET: "e2e-only-secret-not-used-anywhere-else-0000",
      BETTER_AUTH_URL: `http://127.0.0.1:${PORT}`,
      FILE_UPLOAD_DIR: "./private_uploads_test",
      JOB_PROVIDER: "work24",
      JOB_SYNC_ENABLED: "false",
      MAX_UPLOAD_MB: "10",
    },
  },
});
