import { defineConfig } from '@playwright/test';
import { fileURLToPath } from 'node:url';

export default defineConfig({
  testDir: '.',
  testMatch: 'playground.spec.mjs',
  outputDir: '../../test-results/playground',
  workers: 1,
  reporter: 'list',
  use: { baseURL: 'http://127.0.0.1:4174', viewport: { width: 1280, height: 800 } },
  webServer: {
    command: 'node scripts/serve.mjs --site',
    cwd: fileURLToPath(new URL('../..', import.meta.url)),
    url: 'http://127.0.0.1:4174',
  },
});
