import { defineConfig } from 'astro/config';

const githubPages = process.env.GITHUB_ACTIONS === 'true';

export default defineConfig({
  site: githubPages ? 'https://wangnanblue.github.io' : 'https://example.com',
  base: githubPages ? '/postarium' : '/',
  output: 'static',
  vite: {
    build: {
      sourcemap: false,
    },
  },
});
