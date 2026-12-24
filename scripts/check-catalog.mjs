// Build private fixtures outside the repository. Nothing here writes to dist or the public YAML.
import assert from 'node:assert/strict';
import { appendFileSync, cpSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build, preview } from 'astro';
import { chromium } from 'playwright-core';
import { parse, stringify } from 'yaml';
import { readCareer, readCopy, readProfile, readProjects } from '../src/data/catalog.ts';
import { paths } from '../src/i18n/routes.ts';
import { executablePath } from './chromium.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const data = (name) => parse(readFileSync(join(root, 'src/data', name + '.yaml'), 'utf8'));
const projects = data('projects');
const companies = data('career');
const copy = data('copy');
const person = data('profile');

for (const [read, [entry]] of [
  [readCareer, companies],
  [readProjects, projects],
]) {
  assert.throws(() => read('[]'));
  assert.throws(() => read(stringify([entry, entry])), /Duplicate ID/);
  assert.throws(() => read(stringify([entry, { ...entry, id: 'duplicate' }])), /own 3D model/);
  assert.throws(() => read(stringify([{ ...entry, model: 'unknown' }])), /model/);
  assert.throws(() => read(stringify([{ ...entry, model: undefined }])), /model/);
}
assert.throws(() => readProjects(stringify([{ ...projects[0], id: 'job-reserved' }])), /reserved/);
assert.throws(() => readProjects(stringify([{ ...projects[0], summary: { en: 'Missing' } }])), /pt-BR/);
assert.throws(() => readCareer(stringify([{ ...companies[0], roles: [] }])), /roles/);
assert.throws(() => readCareer(stringify([{ ...companies[0], website: 'relative/path' }])), /website/);
const badDate = { ...companies[0].roles[0], start: '2025-13' };
assert.throws(() => readCareer(stringify([{ ...companies[0], roles: [badDate] }])), /start/);
const promotion = (newer, older) => {
  const roles = [newer, older].map((start) => ({ title: companies[0].roles[0].title, start, end: 'present' }));
  return readCareer(stringify([{ ...companies[0], roles }]));
};
assert.doesNotThrow(() => promotion(2025, '2025-03'));
assert.doesNotThrow(() => promotion('2025-03', 2025));
assert.throws(() => promotion('2025-03', '2025-04'), /newest first/);
assert.throws(() => promotion(2024, '2025-03'), /newest first/);
assert.throws(
  () => readProfile(stringify({ ...person, person: { ...person.person, title: { en: 'Only' } } })),
  /pt-BR/,
);
assert.throws(() => readCopy(stringify({ ...copy, career: { en: 'Missing' } })), /pt-BR/);

function fixture(folder, count) {
  for (const file of ['src', 'public', 'package.json', 'tsconfig.json', 'astro.config.mjs']) {
    cpSync(join(root, file), join(folder, file), { recursive: true });
  }
  symlinkSync(join(root, 'node_modules'), join(folder, 'node_modules'), 'dir');
  const write = (name, rows) => writeFileSync(join(folder, 'src/data', name + '.yaml'), stringify(rows));
  // Test doubles reuse geometry only inside this temporary copy. Production requires a dedicated model per entry.
  const samples = (rows, registry, field) =>
    Array.from({ length: count }, (_, i) => {
      const original = rows[i % rows.length];
      if (i < rows.length) return original;
      const id = 'fixture-' + i;
      const alias = `\n${registry}['${id}'] = ${registry}['${original.model}'];\n`;
      appendFileSync(join(folder, 'src/data/models.ts'), alias);
      if (registry === 'planets')
        appendFileSync(join(folder, 'src/scene/places.ts'), alias.replaceAll('planets', 'landmarks'));
      return { ...original, id, model: id, [field]: 'Sample ' + i };
    }).reverse();
  const work = samples(projects, 'scenes', 'name');
  const jobs = samples(companies, 'planets', 'company');
  const title = { en: 'New role', 'pt-BR': 'Novo cargo' };
  jobs[0] = { ...jobs[0], roles: [{ title, start: 2099, end: 'present' }, ...jobs[0].roles] };
  work[0] = {
    ...work[0],
    name: { en: 'A custom project', 'pt-BR': 'Um projeto personalizado' },
    summary: { en: 'Very long copy. '.repeat(45), 'pt-BR': 'Texto comprido. '.repeat(45) },
  };
  write('career', jobs);
  write('projects', work);
  write('copy', { ...copy, projects: { en: 'Playground', 'pt-BR': 'Laboratório' } });
  return { jobs, work, title };
}

async function check(page, origin, locale, { jobs, work, title }) {
  const count = work.length;
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  page.setDefaultTimeout(10000);
  const home = origin + paths.home[locale];
  await page.goto(home + '#projects');
  await page.locator('html[data-scene=ready]').waitFor();
  const active = async (id) => assert.equal(await page.locator('[data-shot].active').getAttribute('data-shot'), id);
  await active(work[0].id);
  assert.equal(await page.locator('article.active h2').innerText(), work[0].name[locale]);
  assert.ok(
    (await page.locator('article.active .kicker').textContent()).includes(
      locale === 'en' ? 'Playground' : 'Laboratório',
    ),
  );
  await page.locator('article.active .actions button').click();
  await page.locator('.manual:popover-open .close').click();
  await page.locator('.map').click();
  assert.equal(await page.locator('#atlas nav a').count(), count + 3);
  await page.locator('#atlas button').click();

  for (const [group, limit, ids] of [
    ['projects', 3, work.map((p) => p.id)],
    ['experience', 5, jobs.map((c) => 'job-' + c.id)],
  ]) {
    if (group === 'experience') {
      await page.locator('.map').click();
      await page.locator('#atlas a[href="#experience"]').click();
      assert.equal(await page.locator('.active > .copy .job-title').innerText(), title[locale]);
      await page.locator('.active > .copy .actions button').click();
      assert.equal(await page.locator('.log:popover-open .entry').count(), jobs[0].roles.length);
      await page.keyboard.press('Escape');
    }
    const track = page.locator('#' + group + ' [data-window]');
    const checkStop = async (id) => {
      await active(id);
      assert.equal(await track.locator('a:visible').count(), Math.min(count, limit));
      assert.equal(await track.locator('a[aria-current]:visible').getAttribute('data-choice'), id);
      assert.ok((await page.locator('.language').getAttribute('href')).endsWith('#' + id));
    };
    for (const [index, id] of ids.entries()) {
      if (index) await page.keyboard.press('ArrowRight');
      await checkStop(id);
    }
    for (const id of ids.slice(0, -1).reverse()) {
      await page.keyboard.press('ArrowLeft');
      await checkStop(id);
    }
    if (count > limit) {
      await page.locator('article.active .view-all').click();
      const list = page.locator('.directory:popover-open a');
      assert.equal(await list.count(), count);
      await list.last().click();
      await checkStop(ids.at(-1));
      await page.goBack();
      await checkStop(ids[0]);
    }
  }
  if (jobs.some((job) => job.id === 'simples-dental')) {
    await page.goto(home + '#stop-1');
    await page.locator('#job-simples-dental.active h2').waitFor();
  }
  if (count === 1) {
    await page.locator('.home').click();
    await page.locator('#pet').click();
    await page.locator('.arcade').click();
    if (await page.locator('#pet').isVisible()) await page.locator('#pet').click();
    await page.locator('.mail').click();
    for (const button of await page.locator('[data-picnic]').all()) await button.click();
    assert.equal(await page.locator('[data-count]').textContent(), '4/4');
  }
  await page.goto(origin + paths.resume[locale]);
  assert.equal(await page.locator('.entries article').count(), count * 2);
  assert.equal(await page.locator('.entries h4').first().innerText(), title[locale]);
  assert.deepEqual(
    await page
      .locator('.entries')
      .first()
      .locator('h3 a')
      .evaluateAll((links) => links.map((a) => [a.textContent, a.getAttribute('href')])),
    jobs.filter((job) => job.website).map((job) => [job.company, job.website]),
  );
  assert.equal(
    await page.locator('.entries h4').count(),
    jobs.reduce((sum, c) => sum + c.roles.length, 0),
  );
  assert.deepEqual(errors, []);
}

const browser = await chromium.launch({
  executablePath,
  args: ['--use-angle=gl-egl', '--ignore-gpu-blocklist', '--enable-gpu'],
});
try {
  for (const size of [1, 5, 10, 20]) {
    const folder = mkdtempSync(join(tmpdir(), 'atlas-catalog-'));
    let app;
    try {
      const test = fixture(folder, size);
      process.chdir(folder);
      const config = { root: folder, logLevel: 'error', server: { host: '127.0.0.1', port: 0 } };
      await build(config);
      app = await preview(config);
      for (const [locale, width, height] of [
        ['en', 1440, 900],
        ['pt-BR', 360, 640],
      ]) {
        const page = await browser.newPage({ viewport: { width, height }, reducedMotion: 'reduce' });
        await check(page, 'http://127.0.0.1:' + app.port, locale, test);
        await page.close();
      }
      console.log('Passed both languages and screen sizes. Projects and employers per list:', size);
    } finally {
      await app?.stop();
      process.chdir(root);
      rmSync(folder, { recursive: true, force: true });
    }
  }
} finally {
  await browser.close();
}
