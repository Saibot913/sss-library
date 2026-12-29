import { defineConfig, devices } from '@playwright/test'
import path from 'node:path'
import { getBaseUrl, PORT } from './tests/support/base-url'
import { localSupabase } from './tests/support/local-supabase'

// package.json sets "type": "module", so this file loads as ESM - no __dirname.
const __dirname = import.meta.dirname

// Fails here, before anything starts, unless a local Supabase is running.
const { url: supabaseUrl, publishableKey } = localSupabase()
const baseURL = getBaseUrl()

export default defineConfig({
  testDir: './tests/e2e',
  outputDir: './test-results',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  // One worker everywhere: the checkout and staff-return specs both reserve
  // copies for the same seeded patron, so running them in parallel makes one
  // click the other's reservation. CI was already serial; local now matches.
  workers: 1,
  reporter: [
    ['html', { outputFolder: 'playwright-report', open: 'never' }],
    ['junit', { outputFile: 'test-results/results.xml' }],
    ['list'],
  ],
  timeout: 60_000,
  expect: { timeout: 10_000 },
  use: {
    baseURL,
    actionTimeout: 15_000,
    navigationTimeout: 30_000,
    trace: 'retain-on-failure-and-retries',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },
  globalSetup: path.resolve(__dirname, './tests/support/global-setup.ts'),
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
  webServer: {
    command: `pnpm dev`,
    url: baseURL,
    // Always our own server: one already running could be using the live database.
    reuseExistingServer: false,
    timeout: 120_000,
    // These win over the app's .env, which points at live.
    env: { PORT, VITE_SUPABASE_URL: supabaseUrl, VITE_SUPABASE_PUBLISHABLE_KEY: publishableKey },
  },
})
