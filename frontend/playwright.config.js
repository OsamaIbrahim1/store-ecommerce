// End-to-end tests: a real browser drives the real storefront against the real API and MongoDB.
// Local:  start MongoDB, then in backend/: npm run seed:data && npm start
//         in frontend/: npm run test:e2e   (starts `npm run dev` on :5173 unless it is already running)
import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: './e2e',
  timeout: 60_000,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: process.env.E2E_BASE_URL || 'http://localhost:5173',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  webServer: process.env.E2E_BASE_URL
    ? undefined
    : {
        command: 'npm run dev',
        url: 'http://localhost:5173',
        reuseExistingServer: true,
        timeout: 120_000,
        env: { VITE_BACKEND_URL: process.env.VITE_BACKEND_URL || 'http://localhost:4000' },
      },
})
