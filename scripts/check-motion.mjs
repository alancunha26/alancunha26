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
  assert.equal(await changed(observatory), false, 'The scene moved with reduced motion on');
  const first = await page.screenshot(observatory);
  await page.getByRole('link', { name: 'Experience', exact: true }).click();
  const tracks = { clip: { x: 835, y: 440, width: 300, height: 200 } };
  const tram = await page.screenshot(tracks);
  await button.evaluate((toggle) => new Promise((resolve) => {
    const requestFrame = window.requestAnimationFrame;
    const frameStart = performance.now() - 2;
    window.requestAnimationFrame = (draw) => requestFrame(() => {
      window.requestAnimationFrame = requestFrame;
      draw(frameStart);
      toggle.click();
      resolve();
    });
    toggle.click();
  }));
  assert.ok(tram.equals(await page.screenshot(tracks)), 'An early first frame displaced the tram');

  await page.getByRole('link', { name: 'Contact', exact: true }).click();
  assert.ok(await page.locator('#contact h2').evaluate((title) => title.getBoundingClientRect().top < innerHeight));
  assert.equal(await changed(picnic), false, 'The scene kept moving after a section jump');
  assert.ok(!first.equals(await page.screenshot(observatory)), 'The scene did not change at Contact');

  await button.click();
  assert.equal(await changed(picnic), true, 'Play did not restart the scene');
  await button.click();
  assert.equal(await changed(picnic), false, 'Pause did not stop the scene');

  await page.setViewportSize(phone);
  const copy = page.locator('#sloparty .lead');
  await copy.evaluate((text) => text.scrollIntoView({ block: 'center' }));
  const visible = await copy.screenshot();
  await page.locator('canvas').evaluate((canvas) => canvas.style.visibility = 'hidden');
  assert.ok(visible.equals(await copy.screenshot()), 'The planet covers the project text on a phone');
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
    assert.ok(picture && Math.abs(picture.width / picture.height - 1.6) < 0.01, 'The poster is cropped');
    const observatory = picture.x + 0.71 * picture.width;
    assert.ok(Math.abs(observatory - viewport.width / 2) < 1, 'The observatory is off center');
  }
  assert.equal(await page.getByRole('button').count(), 0);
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
  assert.deepEqual(errors, []);
  console.log('Checked reduced motion, navigation, playback, a failed scene and the page without JavaScript.');
} finally {
  await browser?.close();
  await app.stop();
}
