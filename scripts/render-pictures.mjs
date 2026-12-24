// Run: node scripts/render-pictures.mjs [previews] [stills] [atlas] [eclipse] [press] [cartridges] [banner]
import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { dev } from 'astro';
import { chromium } from 'playwright-core';
import { scenes as projectScenes } from '../src/data/models.ts';
import { locales, paths, previewImage } from '../src/i18n/routes.ts';
import { executablePath } from './chromium.mjs';

const BANNER = { frames: 180, rate: 15 };
const root = fileURLToPath(new URL('..', import.meta.url));
const decode = (dataUrl) => Buffer.from(dataUrl.split(',')[1], 'base64');
const frameName = (i) => String(i).padStart(3, '0') + '.png';

async function renderLoop() {
  const model = join(root, 'models/alan/stargazers.blend');
  const hash = createHash('sha256').update(readFileSync(model)).digest('hex');
  const directory = join(root, 'node_modules/.cache/stargazers', hash);
  const files = Array.from({ length: BANNER.frames }, (_, i) => join(directory, frameName(i)));
  if (!files.every((file) => existsSync(file))) {
    mkdirSync(directory, { recursive: true });
    await promisify(execFile)('uv', ['run', join(root, 'scripts/pictures/render-loop.py'), model, directory], {
      maxBuffer: 16 * 1024 * 1024,
    });
  }
  return files;
}

// Writing each image into public must not reload the other pages in the middle of a render.
const server = await dev({ root, logLevel: 'error', server: { port: 0 }, vite: { server: { hmr: false, watch: null, ws: false } } });
const origin = `http://localhost:${server.address.port}`;
const browser = await chromium.launch({
  executablePath,
  args: ['--use-angle=gl-egl', '--ignore-gpu-blocklist', '--enable-gpu'],
});

const openScenes = async (module = 'scenes') => {
  const page = await browser.newPage();
  await page.goto(`${origin}/404`);
  return page.evaluateHandle((url) => import(url), '/scripts/pictures/' + module + '.ts');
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

  /** The project links and the hidden cat model in README.md. */
  cartridges: async () => {
    for (const id of ['sloparty', 'dotfiles', 'importers', 'bonus']) {
      const profile = await openScenes('profile');
      const art = await profile.evaluate((module, name) => name === 'bonus' ? module.bonus() : module.cartridge(name), id);
      writeFileSync(join(root, 'readme', id + '.webp'), decode(art));
    }
  },

  /** Use the same shot for the wave and the reduced-motion still. */
  banner: async () => {
    const layers = await renderLoop();
    const profile = await openScenes('profile');
    writeFileSync(join(root, 'readme/portrait.webp'), decode(await profile.evaluate((module) => module.portrait())));
    const draw = await profile.evaluateHandle((module) => module.openBanner());
    const frames = mkdtempSync(join(tmpdir(), 'banner-'));
    try {
      writeFileSync(join(frames, 'still.png'), decode(await draw.evaluate((frame) => frame())));
      for (let i = 0; i < BANNER.frames; i++) {
        const picture = await draw.evaluate((frame, data) => frame(data), {
          progress: (i + 0.5) / BANNER.frames,
          image: 'data:image/png;base64,' + readFileSync(layers[i], 'base64'),
        });
        writeFileSync(join(frames, frameName(i)), decode(picture));
      }
      await promisify(execFile)('ffmpeg', [
        '-y', '-loglevel', 'error', '-i', join(frames, 'still.png'),
        '-c:v', 'libwebp', '-quality', '90', join(root, 'readme/stargazers.webp'),
      ]);
      const keepTitleFromFirstFrame = [
        'format=yuva420p,split[full][alpha]',
        '[alpha]alphaextract,drawbox=w=558:h=ih:color=black:t=fill:enable=n,' +
          'drawbox=w=620:y=222:h=ih:color=black:t=fill:enable=n,' +
          "gblur=sigma=2:steps=3,lut='clip((val-20)*255/231,0,255)'[mask]",
        '[full][mask]alphamerge',
      ].join(';');
      await promisify(execFile)('ffmpeg', [
        '-y', '-loglevel', 'error', '-framerate', String(BANNER.rate), '-i', join(frames, '%03d.png'),
        '-vf', keepTitleFromFirstFrame, '-c:v', 'libwebp', '-loop', '0',
        '-quality', '92', '-compression_level', '5', join(root, 'readme/banner.webp'),
      ]);
    } finally {
      rmSync(frames, { recursive: true });
    }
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
