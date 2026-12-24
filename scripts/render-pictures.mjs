// Renders the pictures that ship as files, all from the live scene. Needs a graphics card, ffmpeg and Chromium.
// Run: node scripts/render-pictures.mjs [previews] [stills] [atlas] [eclipse] [press] [postcards] [banner]
import { execFile } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { dev } from 'astro';
import { chromium } from 'playwright-core';
import { scenes as projectScenes } from '../src/data/models.ts';
import { locales, paths, previewImage } from '../src/i18n/routes.ts';
import { executablePath } from './chromium.mjs';

const BANNER = { width: 1280, height: 480, frames: 80, rate: 12 };
const root = fileURLToPath(new URL('..', import.meta.url));
const decode = (dataUrl) => Buffer.from(dataUrl.split(',')[1], 'base64');

// Writing each image into public must not reload the other pages in the middle of a render.
const server = await dev({ root, logLevel: 'error', server: { port: 0 }, vite: { server: { hmr: false, watch: null, ws: false } } });
const origin = `http://localhost:${server.address.port}`;
const browser = await chromium.launch({
  executablePath,
  args: ['--use-angle=gl-egl', '--ignore-gpu-blocklist', '--enable-gpu'],
});

const openScenes = async () => {
  const page = await browser.newPage();
  await page.goto(`${origin}/404`);
  return page.evaluateHandle(() => import('/scripts/pictures/scenes.ts'));
};

const tasks = {
  /** The home page without its controls, for link previews. */
  previews: () =>
    Promise.all(
      locales.map(async (locale) => {
        const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, reducedMotion: 'reduce' });
        await page.goto(origin + paths.home[locale]);
        await page.addStyleTag({
          content: 'header, .motion, .album, .intro, .launch, #pet, astro-dev-toolbar { display: none !important }',
        });
        await page.waitForSelector('html[data-scene="ready"]', { state: 'attached' });
        await page.waitForTimeout(3000);
        await page.screenshot({ path: join(root, 'public', previewImage[locale]) });
      }),
    ),

  /** The icons, and the poster for browsers without WebGL. */
  stills: async () => {
    const scenes = await openScenes();
    writeFileSync(join(root, 'public/planet.webp'), decode(await scenes.evaluate((module) => module.poster())));
    writeFileSync(join(root, 'public/icon.png'), decode(await scenes.evaluate((module) => module.icon(96))));
    writeFileSync(join(root, 'public/apple-touch-icon.png'), decode(await scenes.evaluate((module) => module.icon(180))));
  },

  atlas: async () => {
    const scenes = await openScenes();
    const save = (name, url) => writeFileSync(join(root, 'public', name), decode(url));
    const names = ['home', ...Object.values(projectScenes).map(model=>model.shot), 'orbit', 'contact'];
    const places = await scenes.evaluate((module, ids) => module.destinations(ids), names);
    places.forEach((place, i) => save(`map-${names[i]}.webp`, place));
    for (const coat of ['seal', 'calico', 'lilac', 'lynx']) {
      save(`cat-${coat}.png`, await scenes.evaluate((module, color) => module.icon(96, color), coat));
    }
    save('cover.webp', await scenes.evaluate((module) => module.cover()));
    save('picnic.webp', await scenes.evaluate((module) => module.souvenir()));
  },

  eclipse: async () => {
    const page = await browser.newPage({ reducedMotion: 'reduce' });
    await page.goto(origin + '/studio/eclipse');
    await page.waitForSelector('header button:not([hidden])');
    for (const [name, width, height] of [['eclipse', 1600, 1000], ['eclipse-phone', 780, 1688]]) {
      await page.setViewportSize({ width, height });
      const poster = await page.locator('canvas').evaluate((canvas) => {
        window.dispatchEvent(new Event('resize'));
        return canvas.toDataURL('image/webp', 0.93);
      });
      writeFileSync(join(root, 'public', name + '.webp'), decode(poster));
    }
    await page.close();
  },

  press: async () => {
    const page = await browser.newPage({ reducedMotion: 'reduce' });
    await page.goto(origin + '/studio/press');
    await page.waitForSelector('#pause:not([hidden])');
    for (const coat of ['calico', 'lilac', 'lynx', 'seal']) {
      const portrait = await page.locator('canvas').evaluate((canvas) => {
        document.querySelector('#next').click();
        return canvas.toDataURL('image/webp', 0.93);
      });
      writeFileSync(join(root, 'public', 'print-' + coat + '.webp'), decode(portrait));
    }
    await page.close();
  },

  /** The four links in README.md. */
  postcards: () =>
    Promise.all(
      Object.entries({
        sloparty: 'Sloparty',
        dotfiles: 'Dotfiles',
        importers: 'Rulebook importers',
        orbit: 'Resume',
      }).map(async ([shot, caption]) => {
        const scenes = await openScenes();
        const card = await scenes.evaluate((module, [name, text]) => module.postcard(name, text), [shot, caption]);
        writeFileSync(join(root, `readme/${caption.split(' ')[0].toLowerCase()}.webp`), decode(card));
      }),
    ),

  /** The animation at the top of README.md. */
  banner: async () => {
    const scenes = await openScenes();
    const draw = await scenes.evaluateHandle((module, { width, height }) => module.openBanner(width, height), BANNER);
    const frames = mkdtempSync(join(tmpdir(), 'banner-'));
    for (let i = 0; i < BANNER.frames; i++) {
      const picture = await draw.evaluate((frame, progress) => frame(progress), i / BANNER.frames);
      writeFileSync(join(frames, `${String(i).padStart(3, '0')}.png`), decode(picture));
    }
    await promisify(execFile)('ffmpeg', [
      ...['-y', '-loglevel', 'error', '-framerate', String(BANNER.rate), '-i', join(frames, '%03d.png')],
      ...['-c:v', 'libwebp_anim', '-loop', '0', '-quality', '74', '-compression_level', '4', join(root, 'readme/banner.webp')],
    ]);
    rmSync(frames, { recursive: true });
  },
};

const chosen = process.argv.length > 2 ? process.argv.slice(2) : Object.keys(tasks);
try {
  await Promise.all(chosen.map((name) => tasks[name]()));
} finally {
  await browser.close();
  await server.stop();
}
process.exit(0);
