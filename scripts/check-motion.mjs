import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { preview } from 'astro';
import { chromium } from 'playwright-core';
import { paths } from '../src/i18n/routes.ts';
import { executablePath } from './chromium.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const app = await preview({ root, logLevel: 'warn', server: { host: '127.0.0.1', port: 0 } });
const origin = `http://127.0.0.1:${app.port}`;
const phone = { width: 390, height: 844 };
const errors = [];

const watchPlayback = (page) =>
  page.locator('canvas').evaluate(async (canvas) => {
    await new Promise(requestAnimationFrame);
    const gl = canvas.getContext('webgl2');
    const methods = ['drawArrays', 'drawElements'];
    let draws = 0;
    for (const name of methods) {
      const draw = gl[name];
      gl[name] = function (...args) {
        draws++;
        return draw.apply(this, args);
      };
    }
    try {
      const animations = document.getAnimations().filter((animation) => animation.playState === 'running').length;
      await new Promise((resolve) => setTimeout(resolve, 350));
      return { draws, animations };
    } finally {
      for (const name of methods) delete gl[name];
    }
  });

const checkMotion = async (browser) => {
  const page = await browser.newPage({ viewport: { width: 1366, height: 768 }, reducedMotion: 'reduce' });
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto(origin + paths.home.en);
  const button = page.getByRole('button', { name: 'Pause animation' });
  await button.waitFor({ timeout: 15000 });
  const observatory = { clip: { x: 780, y: 100, width: 480, height: 550 } };
  const picnic = { clip: { x: 106, y: 100, width: 480, height: 550 } };
  const changed = async (view) => {
    const before = await page.screenshot(view);
    await page.waitForTimeout(350);
    return !before.equals(await page.screenshot(view));
  };

  assert.equal(await button.getAttribute('aria-pressed'), 'true');
  assert.deepEqual(await watchPlayback(page), { draws: 0, animations: 0 }, 'The scene moved with reduced motion on');
  const first = await page.screenshot(observatory);
  await page.getByRole('link', { name: 'Experience', exact: true }).click();
  const tracks = { clip: { x: 835, y: 440, width: 300, height: 200 } };
  const tram = await page.screenshot(tracks);
  await button.evaluate(
    (toggle) =>
      new Promise((resolve) => {
        const requestFrame = window.requestAnimationFrame;
        const frameStart = performance.now() - 2;
        window.requestAnimationFrame = (draw) =>
          requestFrame(() => {
            window.requestAnimationFrame = requestFrame;
            draw(frameStart);
            toggle.click();
            resolve();
          });
        toggle.click();
      }),
  );
  assert.ok(tram.equals(await page.screenshot(tracks)), 'An early first frame displaced the tram');

  await page.getByRole('link', { name: 'Contact', exact: true }).click();
  assert.ok(await page.locator('#contact h2').evaluate((title) => title.getBoundingClientRect().top < innerHeight));
  assert.deepEqual(
    await watchPlayback(page),
    { draws: 0, animations: 0 },
    'The scene kept moving after a section jump',
  );
  assert.ok(!first.equals(await page.screenshot(observatory)), 'The scene did not change at Contact');

  await button.click();
  assert.equal(await changed(picnic), true, 'Play did not restart the scene');
  await button.click();
  assert.deepEqual(await watchPlayback(page), { draws: 0, animations: 0 }, 'Pause did not stop the scene');

  await page.setViewportSize(phone);
  const copy = page.locator('#sloparty .lead');
  await copy.evaluate((text) => text.scrollIntoView({ block: 'center' }));
  const visible = await copy.screenshot();
  await page.locator('canvas').evaluate((canvas) => (canvas.style.visibility = 'hidden'));
  assert.ok(visible.equals(await copy.screenshot()), 'The planet covers the project text on a phone');
  await page.close();
};

const checkAtlas = async (browser, viewport, path) => {
  const page = await browser.newPage({ viewport, reducedMotion: 'reduce' });
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto(origin + path);
  await page.locator('#motion').waitFor();
  if (viewport === phone) {
    await page.setViewportSize({ width: phone.height, height: phone.width });
    await page.waitForFunction(
      () =>
        document.querySelector('#pet').getBoundingClientRect().top >=
        document.querySelector('h1').getBoundingClientRect().bottom,
    );
    await page.setViewportSize(phone);
  }
  const count = page.locator('[data-count]');
  for (const [index, stop] of ['top', 'sloparty', 'dotfiles', 'importers'].entries()) {
    await page.locator('.map').click();
    await page.locator(`#atlas a[href="#${stop}"]`).click();
    await page.locator('#pet').click({ timeout: 5000 });
    assert.equal(await count.textContent(), `${index + 1}/4`, stop);
  }
  assert.ok(
    await page.locator('#notice').evaluate((pill) => {
      const box = pill.getBoundingClientRect();
      const text = pill.querySelector('span').getBoundingClientRect();
      return text.right <= box.right && box.right <= innerWidth && box.left >= 0;
    }),
    'The wallpaper notice overflows',
  );
  await page.reload();
  await page.locator('.map').click();
  assert.equal(await count.textContent(), '4/4');
  const [download] = await Promise.all([page.waitForEvent('download'), page.locator('#reward').click()]);
  assert.equal(await download.failure(), null);
  assert.equal(download.suggestedFilename(), 'alan-cunha-picnic.webp');
  await page.close();
};

const checkStudy = async (browser, viewport, path, study) => {
  const page = await browser.newPage({ viewport, reducedMotion: 'reduce' });
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto(origin + path + '/studio/' + study);
  const pause = page.locator('header button');
  await pause.waitFor({ timeout: 10000 });
  assert.equal(await pause.getAttribute('aria-pressed'), 'true');
  await pause.click();
  assert.equal(await pause.getAttribute('aria-pressed'), 'false');
  assert.ok((await watchPlayback(page)).draws > 0, study);
  await pause.click();
  assert.deepEqual(await watchPlayback(page), { draws: 0, animations: 0 }, study);
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), study);
  if (study === 'press') {
    const cat = page.locator('.index b');
    await page.locator('#previous').click();
    assert.equal(await cat.textContent(), '04');
    await page.locator('.portrait').click();
    assert.equal(await cat.textContent(), '01');
  } else {
    assert.ok(
      await page.locator('#contact figure svg').evaluate((chart) => {
        const box = chart.viewBox.baseVal;
        const stars = chart.getBBox();
        return (
          stars.x >= box.x &&
          stars.y >= box.y &&
          stars.x + stars.width <= box.x + box.width &&
          stars.y + stars.height <= box.y + box.height
        );
      }),
      'The chart clips a star',
    );
  }
  await page.locator('#dotfiles summary').click();
  assert.ok(await page.locator('#dotfiles p').last().isVisible());
  await page.locator('#experience summary').first().click();
  assert.ok(await page.locator('#experience p strong').first().isVisible());
  await page.close();
};

const checkPoster = async (browser, javaScriptEnabled) => {
  const page = await browser.newPage({ viewport: phone, javaScriptEnabled });
  page.on('pageerror', (error) => errors.push(error.message));
  if (javaScriptEnabled) await page.route('**/cats.*.bin', (route) => route.abort());
  await page.goto(origin + paths.home['pt-BR']);
  if (javaScriptEnabled) await page.waitForSelector('canvas', { state: 'detached', timeout: 10000 });
  await page.evaluate(() => document.fonts.ready);
  const poster = page.getByRole('main').getByRole('img').first();
  assert.ok(await poster.evaluate((img) => img.naturalWidth > 0 && getComputedStyle(img).position === 'fixed'));
  for (const viewport of [phone, { width: phone.height, height: phone.width }]) {
    await page.setViewportSize(viewport);
    const heading = await page.getByRole('heading', { level: 1 }).boundingBox();
    const picture = await poster.boundingBox();
    assert.ok(heading && heading.y + heading.height < viewport.height, 'The name is cut off on the phone');
    assert.ok(picture && Math.abs(picture.width / picture.height - 2) < 0.01, 'The poster is cropped');
    const observatory = picture.x + 0.5 * picture.width;
    assert.ok(Math.abs(observatory - viewport.width / 2) < 1, 'The observatory is off center');
  }
  assert.equal(await page.getByRole('button', { name: 'Pausar animação' }).count(), 0);
  await page.close();
};

let browser;
try {
  browser = await chromium.launch({
    executablePath,
    args: ['--use-angle=gl-egl', '--ignore-gpu-blocklist', '--enable-gpu'],
  });
  await checkMotion(browser);
  await checkPoster(browser, true);
  await checkPoster(browser, false);
  for (const [viewport, path] of [
    [phone, '/pt-br'],
    [{ width: 1440, height: 900 }, ''],
  ]) {
    await checkAtlas(browser, viewport, path || '/');
    for (const study of ['eclipse', 'press']) await checkStudy(browser, viewport, path, study);
  }
  assert.deepEqual(errors, []);
  console.log(
    'Checked motion, navigation, fallbacks, the four cats, the download and both studies on desktop and phone.',
  );
} finally {
  await browser?.close();
  await app.stop();
}
