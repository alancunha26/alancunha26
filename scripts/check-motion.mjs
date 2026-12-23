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
  page.setDefaultTimeout(6500);
  await page.goto(origin + paths.home.en);
  const button = page.getByRole('button', { name: 'Pause animation' });
  await button.waitFor({ timeout: 15000 });
  const paused = async () =>
    assert.deepEqual(await watchPlayback(page), { draws: 0, animations: 0 }, 'The scene kept playing');
  const at = async (id) => {
    await page.locator(`[data-shot="${id}"].active ${id === 'home' ? '.launch' : 'h2'}`).waitFor();
    assert.equal(await page.locator('[data-shot] h2:visible, .launch:visible').count(), 1);
  };
  assert.equal(await button.getAttribute('aria-pressed'), 'true');
  await paused();
  const view = { clip: { x: 780, y: 100, width: 480, height: 550 } };
  const home = await page.screenshot(view);
  await page.locator('.career').click();
  await at('stop-0');
  assert.ok(!home.equals(await page.screenshot(view)), 'The observatory did not change on launch');
  assert.equal(await page.locator('.rack').isVisible(), false);
  assert.equal(await page.locator('.route a').count(), 5);
  await page.locator('[data-choice=stop-1]').click();
  await at('stop-1');
  await page.locator('.copy [popovertarget=log-1]').click();
  await page.keyboard.press('ArrowRight');
  await at('stop-1');
  assert.ok(await page.locator('#log-1 .entry').first().isVisible());
  assert.equal(await page.locator('#log-1 a').getAttribute('href'), paths.resume.en);
  await page.keyboard.press('Escape');
  await page.keyboard.press('ArrowRight');
  await at('stop-2');
  await page.goBack();
  await at('stop-1');
  await paused();
  await page.locator('.home').click();
  await at('home');
  await page.locator('.arcade').click();
  await at('sloparty');
  assert.equal(await page.locator('.route').isVisible(), false);
  await page.locator('[data-toy=sloparty]').click();
  assert.ok(await page.locator('#score').isVisible());
  await page.locator('[data-choice=dotfiles]').click();
  await at('dotfiles');
  await page.locator('[data-toy=dotfiles]').click();
  assert.equal(await page.locator('html.crt').count(), 1);
  await page.locator('[data-choice=importers]').click();
  await at('importers');
  assert.equal(await page.locator('html.crt').count(), 0);
  await page.locator('[data-toy=importers]').click();
  await page.locator('#score').waitFor();
  assert.match(await page.locator('#score').textContent(), /\b([1-9]|1[0-9]|20)!$/);
  await page.locator('#next').click();
  await at('sloparty');
  await page.locator('.mail').click();
  await at('contact');
  await paused();
  await button.click();
  assert.ok((await watchPlayback(page)).draws > 0, 'Play did not restart the scene');
  await page.locator('.shortcut[href="#experience"]').click();
  await page.locator('html[data-travel=launch]').waitFor({ state: 'attached' });
  await button.click();
  await at('stop-0');
  await paused();
  await page.setViewportSize(phone);
  await page.locator('.home').click();
  await page.locator('.arcade').click();
  await at('sloparty');
  assert.ok(
    await page.locator('#sloparty .lead').evaluate((el) => {
      const r = el.getBoundingClientRect();
      return r.bottom < innerHeight && document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2) === el;
    }),
    'The project text is covered on a phone',
  );
  await page.locator('#sloparty .info').click();
  await page.locator('#manual-sloparty .close').click();
  await page.locator('.language').click();
  await page.locator('#motion').waitFor();
  await at('sloparty');
  assert.equal(await page.locator('html').getAttribute('lang'), 'pt-BR');
  await page.close();
};

const checkAtlas = async (browser, viewport, path) => {
  const page = await browser.newPage({ viewport, hasTouch: viewport === phone, reducedMotion: 'reduce' });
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
  await page.evaluate(() => document.fonts.ready);
  assert.ok(
    await page.locator('.launch .arcade').evaluate((key) => {
      const label = [...key.childNodes].find((node) => node.nodeType === Node.TEXT_NODE && node.textContent.trim());
      const range = document.createRange();
      range.selectNodeContents(label);
      return range.getBoundingClientRect().left > key.querySelector('svg').getBoundingClientRect().right;
    }),
    'The controller icon touches the project label',
  );
  if (viewport === phone) {
    await page.locator('.arcade').click();
    const { x, y, width, height } = await page.locator('#sloparty .lead').boundingBox();
    const touch = await page.context().newCDPSession(page);
    for (let i = 0; i <= 6; i++) {
      await touch.send('Input.dispatchTouchEvent', {
        type: i ? 'touchMove' : 'touchStart',
        touchPoints: [{ x: x + width * (0.8 - 0.1 * i), y: y + height / 2 }],
      });
    }
    await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await page.locator('#dotfiles h2').waitFor({ timeout: 3000 });
    await touch.detach();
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
