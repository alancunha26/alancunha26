import sitemap from '@astrojs/sitemap';
import { defineConfig } from 'astro/config';
import { alternates, paths, site } from './src/i18n/routes.ts';

const links = new Map(
  /** @type {(keyof typeof paths)[]} */ (Object.keys(paths)).flatMap((page) =>
    alternates(page).map(({ url }) => [url, alternates(page)]),
  ),
);

const codeSplitting = {
  groups: [
    { name: 'three-core', test: /\/three\.core\.js$/ },
    { name: 'three-webgl', test: /\/three\.module\.js$/ },
  ],
};

export default defineConfig({
  site,
  trailingSlash: 'never',
  build: { format: 'file' },
  vite: { build: { rolldownOptions: { output: { codeSplitting } } } },
  integrations: [
    sitemap({
      filter: (url) => !url.includes('/studio/'),
      serialize: (item) => ({ ...item, links: links.get(new URL(item.url).href) }),
    }),
  ],
});
