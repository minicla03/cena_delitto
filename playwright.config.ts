import { defineConfig } from '@playwright/test'

const PORT = 8788

/** Prova la versione costruita, servita da Wrangler come in produzione. */
export default defineConfig({
  testDir: 'e2e',
  outputDir: 'test-results',
  timeout: 60_000,
  expect: { timeout: 7_000 },
  fullyParallel: true,
  workers: 2,
  reporter: 'list',
  use: { baseURL: `http://localhost:${PORT}`, screenshot: 'only-on-failure', locale: 'it-IT' },
  webServer: {
    command: `npx wrangler dev --port ${PORT} --var ORGANIZER_PASSWORD:prova-e2e --persist-to .wrangler/e2e`,
    url: `http://localhost:${PORT}/api/health`,
    reuseExistingServer: false,
    timeout: 45_000,
  },
})
