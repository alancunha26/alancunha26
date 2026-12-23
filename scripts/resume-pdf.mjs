// Builds the site and prints the resume page of each language to its PDF in public.
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { build, preview } from 'astro';
import { chromium } from 'playwright-core';
import { locales, paths, resumePdf } from '../src/i18n/routes.ts';

const TIMEOUT_MS = 55_000;
const root = fileURLToPath(new URL('..', import.meta.url));

// Playwright kills Chromium when this process exits.
setTimeout(() => {
  console.error(`The PDFs were not ready after ${TIMEOUT_MS / 1000} seconds.`);
  process.exit(1);
}, TIMEOUT_MS).unref();

const executablePath = [process.env.CHROMIUM, '/usr/sbin/chromium', '/usr/bin/chromium'].find(
  (path) => path && existsSync(path),
);
if (!executablePath) {
  console.error('Chromium was not found. Set CHROMIUM to the path of a Chromium binary.');
  process.exit(1);
}

await build({ root, logLevel: 'warn' });
const server = await preview({ root, logLevel: 'warn', server: { host: '127.0.0.1', port: 0 } });
const browser = await chromium.launch({ executablePath, timeout: 20_000 });

try {
  const page = await browser.newPage();
  await page.emulateMedia({ media: 'print' });
  for (const locale of locales) {
    const path = paths.resume[locale];
    const output = fileURLToPath(new URL(`../public${resumePdf[locale]}`, import.meta.url));
    const response = await page.goto(`http://127.0.0.1:${server.port}${path}`);
    if (!response?.ok()) throw new Error(`${path} answered ${response?.status()}`);
    await page.evaluate(() => document.fonts.ready);
    await page.pdf({ path: output, preferCSSPageSize: true, tagged: true });
    console.log(`Wrote ${output}`);
  }
} finally {
  await browser.close();
  await server.stop();
}
process.exit(0);
