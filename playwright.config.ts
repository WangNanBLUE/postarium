import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  use: {
    baseURL: 'http://127.0.0.1:4321',
    viewport: { width: 1440, height: 900 },
  },
  projects: [
    {
      name: 'chromium',
      use: { browserName: 'chromium' },
    },
  ],
  webServer: [
    {
      command: 'npm run admin',
      url: 'http://127.0.0.1:8081/api/health',
      reuseExistingServer: true,
    },
    {
      command: 'npm run build && npx astro preview --host 127.0.0.1',
      url: 'http://127.0.0.1:4321',
      reuseExistingServer: true,
    },
  ],
});
