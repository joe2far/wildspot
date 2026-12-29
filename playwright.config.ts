import { defineConfig, devices } from '@playwright/test';

/**
 * Smoke tests against production builds, with all external services mocked:
 *   static: `npm run build:pages` output served under /wildspot (GitHub Pages layout)
 *   server: `npm run build` output via `next start`, proxying to a local iNaturalist mock
 *
 * Build first: `npm run build && npm run build:pages && npm run test:e2e`.
 * E2E_MODES=static or E2E_MODES=server runs a single mode.
 * Uses the locally installed Google Chrome by default (no browser download);
 * set PLAYWRIGHT_CHANNEL=chromium to use Playwright's bundled browser instead.
 */
const modes = (process.env.E2E_MODES ?? 'static,server').split(',').map((m) => m.trim());
const channel = process.env.PLAYWRIGHT_CHANNEL ?? 'chrome';
const isCI = Boolean(process.env.CI);

const STATIC_PORT = 4310;
const SERVER_PORT = 4311;
const MOCK_PORT = 4312;

export default defineConfig({
  testDir: './tests/e2e',
  timeout: 45_000,
  fullyParallel: true,
  forbidOnly: isCI,
  retries: isCI ? 1 : 0,
  reporter: isCI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    ...devices['Desktop Chrome'],
    channel: channel === 'chromium' ? undefined : channel,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    ...(modes.includes('static')
      ? [{ name: 'static', use: { baseURL: `http://127.0.0.1:${STATIC_PORT}/wildspot/` } }]
      : []),
    ...(modes.includes('server')
      ? [{ name: 'server', use: { baseURL: `http://127.0.0.1:${SERVER_PORT}/` } }]
      : []),
  ],
  webServer: [
    ...(modes.includes('static')
      ? [
          {
            command: `node scripts/serve-static.mjs --dir out --port ${STATIC_PORT} --base /wildspot`,
            url: `http://127.0.0.1:${STATIC_PORT}/wildspot/`,
            reuseExistingServer: !isCI,
          },
        ]
      : []),
    ...(modes.includes('server')
      ? [
          {
            command: `node tests/e2e/inat-mock.cjs ${MOCK_PORT}`,
            url: `http://127.0.0.1:${MOCK_PORT}/health`,
            reuseExistingServer: !isCI,
          },
          {
            command: `npx next start -p ${SERVER_PORT} -H 127.0.0.1`,
            url: `http://127.0.0.1:${SERVER_PORT}/`,
            env: { INAT_API_BASE: `http://127.0.0.1:${MOCK_PORT}/v1` },
            reuseExistingServer: !isCI,
          },
        ]
      : []),
  ],
});
