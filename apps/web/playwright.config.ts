import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { defineConfig, devices } from '@playwright/test';

/**
 * End-to-end tests of the main journey against a production build of the web and
 * the API in test mode (`POST /auth/test-login` instead of Google). Both servers
 * use their own ports, so they never collide with `pnpm dev`, and the API runs on
 * the e2e database, which the API e2e suite rebuilds from the migrations.
 */
const WEB_PORT = 3100;
const API_PORT = 4100;
export const WEB_URL = `http://localhost:${WEB_PORT}`;
export const API_URL = `http://localhost:${API_PORT}`;

const databaseUrl =
  process.env['E2E_DATABASE_URL'] ??
  process.env['TEST_DATABASE_URL'] ??
  'postgres://waven:waven@localhost:5433/waven_test';

const apiEnv = {
  NODE_ENV: 'test',
  E2E_AUTH_BYPASS: 'true',
  PORT: String(API_PORT),
  DATABASE_URL: databaseUrl,
  LOG_LEVEL: 'warn',
  WEB_URL,
  CORS_ORIGINS: WEB_URL,
  GOOGLE_CLIENT_ID: 'e2e-client-id',
  GOOGLE_CLIENT_SECRET: 'e2e-client-secret',
  GOOGLE_CALLBACK_URL: `${WEB_URL}/api/auth/google/callback`,
  JWT_ACCESS_SECRET: 'e2e-access-secret-that-is-long-enough',
  STREAM_TOKEN_SECRET: 'e2e-stream-secret-that-is-long-enough',
  STORAGE_DRIVER: 'local',
  STORAGE_LOCAL_DIR: join(tmpdir(), 'waven-e2e-storage'),
  MEDIA_PUBLIC_URL: `${WEB_URL}/api/media`,
  STREAM_BASE_URL: `${WEB_URL}/api`,
  MAIL_DRIVER: 'memory',
};

export default defineConfig({
  testDir: './e2e',
  globalSetup: './e2e/global-setup.ts',
  timeout: 60_000,
  fullyParallel: true,
  forbidOnly: Boolean(process.env['CI']),
  retries: process.env['CI'] ? 1 : 0,
  reporter: process.env['CI'] ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: WEB_URL,
    locale: 'en-US',
    trace: 'retain-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: [
    {
      // `start:prod` runs the migrations first, like the deployed API.
      command: 'pnpm -F api build && pnpm -F api start:prod',
      url: `${API_URL}/health`,
      env: apiEnv,
      reuseExistingServer: !process.env['CI'],
      timeout: 180_000,
    },
    {
      // The rewrite target is baked in at build time, so the web is built for these ports.
      command: `pnpm build && pnpm exec next start --port ${WEB_PORT}`,
      url: `${WEB_URL}/login`,
      env: { API_PROXY_TARGET: API_URL },
      reuseExistingServer: !process.env['CI'],
      timeout: 300_000,
    },
  ],
});
