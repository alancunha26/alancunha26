import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { preview } from 'astro';
import { chromium } from 'playwright-core';
import { paths } from '../src/i18n/routes.ts';
import { Quaternion, Vector3 } from 'three';
import { faces, Roll, rollDuration } from '../src/scene/d20.ts';
import { FlightPath } from '../src/scene/flight-path.ts';
import { Resolution } from '../src/scene/resolution.ts';
import { executablePath } from './chromium.mjs';

function checkResolution() {
  const screen = new Resolution();
  screen.resize(414, 706, 2);
  const run = (fps, seconds) => {
    const changes = [];
    for (let i = 0; i < fps * seconds; i++) {
      const before = screen.density;
      screen.sample(1 / fps);
      if (screen.density !== before) changes.push(screen.density);
    }
    return changes;
  };
  assert.equal(screen.density, 2);
  assert.deepEqual(run(30, 10), [], 'A phone capped at 30 FPS lost detail');
  assert.deepEqual(run(15, 10), [1.75, 1.5], 'Slow frames should stop reducing resolution at 1.5x');
  screen.resize(414, 650, 2);
  assert.equal(screen.density, 1.5, 'A toolbar resize reset the resolution');
  assert.deepEqual(run(26, 5), [], 'An intermediate frame rate should hold the current resolution');
  assert.deepEqual(run(30, 10), [1.75, 2], 'A 30 FPS phone never recovered');
  assert.deepEqual(run(3, 5), [1.75, 1.5], 'Very slow frames were ignored');
  assert.deepEqual(run(60, 3), [1.75, 2], 'A fast device never recovered');
  run(15, 4);
  assert.deepEqual(run(30, 9), [1.75, 2], 'A second slowdown prevented recovery at 30 FPS');
  screen.sample(0.25);
  assert.deepEqual(run(30, 5), [], 'One long frame reduced the resolution');

  // Model frame time as a function of rendered pixels so a higher density costs more.
  function simulate(frameTime) {
    const phone = new Resolution();
    phone.resize(414, 706, 2);
    const changes = [];
    for (let t = 0; t < 60;) {
      const before = phone.density;
      const gap = frameTime((before / 2) ** 2, t);
      phone.sample(gap);
      if (phone.density !== before) changes.push(phone.density);
      t += gap;
    }
    return { phone, changes };
  }
  const { phone, changes } = simulate((pixels) => Math.ceil(60 * pixels / 22) / 60);
  assert.deepEqual(changes, [1.75, 1.5, 1.75, 1.5], 'Resolution kept switching after a failed increase');
  for (let i = 0; i < 30 * 15; i++) phone.sample(1 / 30);
  assert.equal(phone.density, 2, 'A failed increase permanently blocked recovery');

  // A 20 FPS scene with a 10% load variation over an 11-second animation.
  const varying = simulate((pixels, t) => (pixels / 20) * (1 + 0.1 * Math.sin(2 * Math.PI * t / 11)));
  assert.ok(varying.changes.length <= 6, 'A changing workload kept triggering resolution increases');
  assert.equal(varying.phone.density, 1.5);

  const large = new Resolution();
  large.resize(3840, 2160, 2);
  assert.ok(Math.floor(3840 * large.density) * Math.floor(2160 * large.density) <= 3_600_000);
}

function checkReversal() {
  const path = new FlightPath();
  const pose = (from, to, progress) => path.advance({ from, to, progress }).pose;
  const mid = pose(0, 1, 0.5);
  assert.deepEqual(pose(1, 0, 0), mid, 'Reversing reset the rocket or the stars');
  const turn = pose(1, 0, 0.01);
  for (const key of ['arc', 'height', 'bank', 'boost', 'sky']) {
    assert.ok(Math.abs(turn[key] - mid[key]) < 0.01, `A reversal caused a jump in ${key}`);
  }
  const interrupted = pose(1, 0, 0.4);
  assert.deepEqual(pose(0, 2, 0), interrupted, 'Changing destination mid-turn reset the flight');
  assert.equal(pose(0, 2, 1).sky, 2);
  const launch = pose(-1, 0, 0.25);
  assert.deepEqual(pose(0, 1, 0), launch, 'Changing destination during launch reset the flight');
}

function checkDie() {
  const roll = new Roll();
  const camera = new Quaternion().setFromAxisAngle(new Vector3(1, 2, 3).normalize(), 1.4);
  const forward = new Vector3(0, 0, 1).applyQuaternion(camera);
  const up = new Vector3(0, 1, 0).applyQuaternion(camera);
  assert.equal(new Set(faces.map((f) => f.value)).size, 20);
  for (let value = 1; value <= 20; value++) {
    const face = faces.find((f) => f.value === value);
    const center = face.a.clone().add(face.b).add(face.c).divideScalar(3);
    const norm = center.clone().normalize();
    const opposite = faces.find((f) => f.value === 21 - value);
    assert.ok(opposite.frame.elements.slice(8, 11).every((n, i) => Math.abs(n + norm.getComponent(i)) < 1e-6));
    roll.begin(0, value, true);
    const end = roll.rotation(rollDuration, camera);
    assert.ok(norm.applyQuaternion(end).dot(forward) > 0.99999, 'Face ' + value + ' points away');
    assert.ok(face.a.clone().sub(center).normalize().applyQuaternion(end).dot(up) > 0.99999, 'Upside down ' + value);
  }
}

checkResolution();
checkReversal();
checkDie();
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
  const button = page.locator('#motion');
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
  const { projects, companies } = await page.locator('#scene').evaluate((el) => JSON.parse(el.dataset.itinerary));
  const jobs = companies.map((c) => 'job-' + c.id);
  const first = projects[0].id;
  const stops = ['home', ...projects.map((p) => p.id), 'contact', ...jobs];
  await page.mouse.move(720, 510);
  await page.mouse.down();
  await page.mouse.move(230, 310, { steps: 5 });
  await page.mouse.up();
  await at('home');
  assert.equal(await page.evaluate(() => getComputedStyle(document.body).userSelect), 'none');

  // A wheel burst advances once, including the return from the last job.
  const wheel = async (dir, stop) => {
    await page.waitForTimeout(175);
    await page.evaluate((delta) => {
      for (const step of [98, 71, 22, 4]) window.dispatchEvent(new WheelEvent('wheel', { deltaY: delta * step }));
    }, dir);
    await at(stop);
  };
  await wheel(-1, 'home');
  for (const stop of stops.slice(1)) await wheel(1, stop);
  await wheel(1, 'home');
  await page.goBack();
  await at(jobs.at(-1));
  for (const stop of stops.slice(0, -1).reverse()) await wheel(-1, stop);
  await page.keyboard.press('End');
  await at(jobs.at(-1));
  await page.locator('#next').click();
  await at('home');
  // A lagging tail is still the first gesture. A renewed push starts another.
  await page.waitForTimeout(200);
  const swipe = (deltas) =>
    page.evaluate((deltas) => {
      for (const deltaY of deltas) window.dispatchEvent(new WheelEvent('wheel', { deltaY }));
    }, deltas);
  await swipe([90, 78, 53, 25]);
  await page.waitForTimeout(170);
  await swipe([24, 20, 12]);
  await at(first);
  await swipe([90, 81, 73]);
  await at(stops[2]);
  await page.keyboard.press('Home');
  await page.locator('.career').click();
  await at(jobs[0]);
  assert.ok(!home.equals(await page.screenshot(view)), 'The observatory did not change on launch');
  assert.equal(await page.locator('.rack').isVisible(), false);
  assert.equal(await page.locator('.route a:visible').count(), Math.min(5, jobs.length));
  const second = jobs.length > 1 ? 1 : 0;
  await page.locator('.route a').nth(second).click();
  await at(jobs[second]);
  await page.locator('.active > .copy [popovertarget^="log-"]').click();
  await page.keyboard.press('ArrowRight');
  await at(jobs[second]);
  assert.ok(await page.locator('.log:popover-open .entry').first().isVisible());
  assert.equal(await page.locator('#experience a[href*="/resume"]').count(), 0);
  assert.equal(await page.locator('#controls .resume').getAttribute('href'), paths.resume.en);
  await page.keyboard.press('Escape');
  if (jobs.length > 1) {
    await page.keyboard.press('ArrowRight');
    await at(jobs[second + 1] ?? 'home');
    await page.goBack();
    await at(jobs[second]);
  }
  await paused();
  await page.locator('.home').click();
  await at('home');
  await page.locator('.arcade').click();
  assert.equal(await page.locator('.route').isVisible(), false);
  for (const { id } of projects) {
    await at(id);
    assert.equal(await page.locator('html.crt').count(), 0);
    const action = await page.locator('article.active').getAttribute('data-template');
    await page.locator('article.active [data-toy]').click();
    if (action === 'party') assert.ok(await page.locator('#score').isVisible());
    if (action === 'desk') assert.equal(await page.locator('html.crt').count(), 1);
    if (action === 'library') {
      await page.locator('#score').waitFor();
      assert.match(await page.locator('#score').textContent(), /\b([1-9]|1[0-9]|20)!$/);
    }
    await page.locator('#next').click();
  }
  await at('contact');
  await page.locator('#next').click();
  await at(jobs[0]);
  await page.locator('#prev').click();
  await at('contact');
  await paused();
  await button.click();
  assert.ok((await watchPlayback(page)).draws > 0, 'Play did not restart the scene');
  await page.locator('.shortcut[href="#experience"]').click();
  await page.locator('html[data-travel=launch]').waitFor({ state: 'attached' });
  await button.click();
  await at(jobs[0]);
  await paused();
  if (jobs.length > 1) {
    await button.click();
    await page.keyboard.press('ArrowRight');
    await page.locator('html[data-travel=flight]').waitFor({ state: 'attached' });
    await page.waitForTimeout(530);
    await page.keyboard.press('ArrowLeft');
    await page.locator('html[data-travel]').waitFor({ state: 'detached' });
    await at(jobs[0]);
    await button.click();
    await paused();
  }
  await page.locator('.home').click();
  await page.locator('.arcade').click();
  await button.click();
  const flashes = await page.evaluate(() => {
    const shortcut = document.querySelector('.shortcut[href="#projects"]');
    const mail = document.querySelector('.mail');
    const opacity = (el) => (el.offsetWidth ? Number(getComputedStyle(el).opacity) : 0);
    mail.click();
    for (const animation of document.getAnimations()) {
      if (animation.id === 'header') animation.currentTime = 80;
    }
    const before = [opacity(shortcut), opacity(mail)];
    document.querySelector('#controls .home').click();
    return [opacity(shortcut), opacity(mail)].some((v, i) => v > before[i] + 0.01);
  });
  assert.equal(flashes, false, 'An interrupted header animation flashed at full opacity');
  await button.click();
  await page.setViewportSize(phone);
  await page.locator('.arcade').click();
  await at(first);
  assert.ok(
    await page.locator('article.active .lead').evaluate((el) => {
      const r = el.getBoundingClientRect();
      return r.bottom < innerHeight && document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2) === el;
    }),
    'The project text is covered on a phone',
  );
  await page.locator('article.active .actions [popovertarget^="manual-"]').click();
  await page.locator('.manual:popover-open .close').click();
  await page.evaluate(() => (window.sceneBefore = document.querySelector('canvas')));
  await page.locator('.language').click();
  await page.locator('html[lang="pt-BR"]').waitFor();
  await at(first);
  assert.equal(await page.locator('.resume').getAttribute('href'), '/pt-br/resume');
  assert.ok(
    await page.evaluate(() => window.sceneBefore === document.querySelector('canvas')),
    'Switch rebuilt the scene',
  );
  await page.goBack();
  await page.locator('html[lang="en"]').waitFor();
  await at(first);
  await page.goForward();
  await page.locator('html[lang="pt-BR"]').waitFor();
  await at(first);
  await page.keyboard.press('ArrowRight');
  const following = projects[1]?.id ?? 'contact';
  await at(following);
  await page.evaluate(() => history.go(-2));
  await page.locator('html[lang="en"]').waitFor();
  await at(first);
  await page.evaluate(() => history.go(2));
  await page.locator('html[lang="pt-BR"]').waitFor();
  await at(following);
  await page.keyboard.press('ArrowLeft');
  await at(first);
  assert.equal(await page.locator('#controls .resume + .language + .github').count(), 1);
  for (const width of [320, 360, 390, 414, 540, 768, 900]) {
    await page.setViewportSize({ width, height: 690 });
    assert.ok(
      await page
        .locator('#controls .hud:visible')
        .evaluateAll((items) =>
          items.every(
            (el, i) =>
              el.getBoundingClientRect().right <= innerWidth &&
              (!i || items[i - 1].getBoundingClientRect().right <= el.getBoundingClientRect().left),
          ),
        ),
      'Header overflows at ' + width,
    );
  }
  const desk = page
    .locator('article[data-template="desk"]')
    .filter({ has: page.locator('h2', { hasText: /^Dotfiles$/ }) });
  if (await desk.count()) {
    await page.setViewportSize({ width: 1920, height: 950 });
    const id = await desk.getAttribute('id');
    await page.evaluate((id) => (location.hash = id), id);
    await at(id);
    await page.evaluate(() => document.fonts.ready);
    assert.ok(
      await desk.locator('h2').evaluate((h) => h.offsetHeight < parseFloat(getComputedStyle(h).fontSize) * 1.6),
      'The Dotfiles cursor wrapped onto its own line',
    );
    assert.ok(
      await desk
        .locator('.copy')
        .evaluate(
          (copy) =>
            copy.querySelector('.actions').getBoundingClientRect().bottom <= copy.getBoundingClientRect().bottom + 1,
        ),
      'The Dotfiles actions are clipped on a wide screen',
    );
  }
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
  const projects = await page.locator('.cart').evaluateAll((links) => links.map((a) => a.dataset.choice));
  await page.locator('.map').click();
  const map = page.locator('#atlas');
  const links = await map
    .locator('nav a')
    .evaluateAll((items) => items.map((a) => ({ href: a.hash, x: a.offsetLeft, y: a.offsetTop })));
  assert.deepEqual(
    links.map((a) => a.href),
    ['#top', ...projects.map((id) => '#' + id), '#contact', '#experience'],
  );
  for (const [i, link] of links.entries()) {
    const prev = links[i - 1];
    if (prev) assert.ok(link.x > prev.x || link.y > prev.y + 50, 'Map order differs from scroll order');
  }
  assert.ok(
    await map.locator('.close').evaluate((button) => {
      const box = button.getBoundingClientRect();
      const icon = button.querySelector('svg').getBoundingClientRect();
      return (
        Math.abs(box.y + box.height / 2 - icon.y - icon.height / 2) < 1 &&
        Math.abs(box.x + box.width / 2 - icon.x - icon.width / 2) < 1
      );
    }),
    'Close icon is off center',
  );
  await map.locator('.close').click();
  if (viewport === phone && projects.length > 1) {
    await page.locator('.arcade').click();
    const { x, y, width, height } = await page.locator('article.active .lead').boundingBox();
    const touch = await page.context().newCDPSession(page);
    for (let i = 0; i <= 6; i++) {
      await touch.send('Input.dispatchTouchEvent', {
        type: i ? 'touchMove' : 'touchStart',
        touchPoints: [{ x: x + width * (0.8 - 0.1 * i), y: y + height / 2 }],
      });
    }
    await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await page.locator('#' + projects[1] + ' h2').waitFor({ timeout: 3000 });
    await page.locator('.mail').click();
    const letter = page.locator('.letter');
    const next = await page.locator('#next').boundingBox();
    assert.ok(next.y + next.height < (await letter.boundingBox()).y, 'Contact arrows overlap the letter');
    if (await letter.evaluate((el) => el.scrollHeight === el.clientHeight)) {
      const box = await letter.boundingBox();
      for (let i = 0; i <= 6; i++) {
        await touch.send('Input.dispatchTouchEvent', {
          type: i ? 'touchMove' : 'touchStart',
          touchPoints: [{ x: box.x + box.width * 0.32, y: box.y + box.height * 0.34 + 15 * i }],
        });
      }
      await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      await page.locator('#' + projects.at(-1) + ' h2').waitFor({ timeout: 3000 });
    }
    await touch.detach();
  }
  const count = page.locator('[data-count]');
  let found = 0;
  for (const stop of ['top', ...projects]) {
    await page.locator('.map').click();
    await page.locator(`#atlas a[href="#${stop}"]`).click();
    if (await page.locator('#pet').isVisible()) {
      await page.locator('#pet').click({ timeout: 5000 });
      assert.equal(await count.textContent(), `${++found}/4`, stop);
    }
  }
  if (found < 4) {
    await page.locator('.mail').click();
    for (const cat of await page.locator('[data-picnic]').all()) await cat.click();
    assert.equal(await count.textContent(), '4/4');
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
  const project = page.locator('#projects details').last();
  if (!(await project.evaluate((el) => el.open))) await project.locator('summary').click();
  assert.ok(await project.locator('p').first().isVisible());
  await page.locator('#experience summary').first().click();
  assert.ok(await page.locator('#experience p strong').first().isVisible());
  await page.close();
};

const checkReload = async (browser) => {
  const page = await browser.newPage({ viewport: { width: 1876, height: 954 } });
  page.on('pageerror', (error) => errors.push(error.message));
  page.setDefaultTimeout(10000);
  await page.goto(origin + '/#job-exon-sistemas');
  await page.locator('#motion').waitFor();
  const exon = page.locator('#job-exon-sistemas');
  const id = await page.locator('[data-shot].active').getAttribute('data-shot');
  const assets = Promise.withResolvers();
  await page.route('**/cats.*.bin', async (route) => {
    await assets.promise;
    await route.continue();
  });
  const request = page.waitForRequest('**/cats.*.bin');
  await page.reload({ waitUntil: 'domcontentloaded' });
  await request;
  try {
    assert.ok(await page.locator('.sky').isVisible(), 'The loading sky is missing');
    assert.ok(await page.locator('main').isHidden(), 'The static layout appeared during reload');
    assert.ok(await page.locator('#controls').isHidden(), 'The wrong controls appeared during reload');
  } finally {
    assets.resolve();
  }
  await page.locator('#motion').waitFor();
  assert.equal(await page.locator('[data-shot].active').getAttribute('data-shot'), id);
  assert.ok(await page.locator('.poster').isHidden());
  if (await exon.count()) {
    assert.equal(await exon.locator('h2').innerText(), 'Exon Sistemas');
    assert.ok(await exon.locator('.copy').evaluate((el) => el.scrollHeight <= el.clientHeight));
  }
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
  await checkReload(browser);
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
