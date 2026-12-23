import sitemap from '@astrojs/sitemap';
import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://alancunha.com',
  trailingSlash: 'never',
  build: { format: 'file' },
  integrations: [sitemap()],
});
