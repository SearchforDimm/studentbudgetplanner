import { defineConfig } from '@playwright/test'

// Memakai Chrome yang sudah terpasang dan database lokal terpisah. Jalankan `npm run build` dulu.
export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  workers: 4,
  reporter: 'list',
  timeout: 45_000,
  use: { contextOptions: { reducedMotion: 'reduce' }, baseURL: 'http://localhost:3200', channel: 'chrome', viewport: { width: 390, height: 844 }, locale: 'id-ID', screenshot: 'only-on-failure' },
  webServer: {
    command: 'npm run seed:demo && npm run start -- -p 3200',
    url: 'http://localhost:3200/masuk',
    env: { LOCAL_DATA_DIR: '.data/e2e', FAKE_TODAY: '2026-10-28', ALLOW_LOCAL_BACKEND: '1', NEXT_PUBLIC_SITE_URL: 'http://localhost:3200' },
    stdout: 'pipe',
    timeout: 60_000,
  },
})
