// Checks the built pages in dist. Run it after `pnpm build`.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const ORIGIN = 'https://alancunha.com';
const dist = fileURLToPath(new URL('../dist', import.meta.url));

if (!existsSync(dist)) {
  console.error('dist does not exist. Run `pnpm build` first.');
  process.exit(1);
}

const files = readdirSync(dist, { recursive: true }).map((file) => join(dist, file));
const pages = files.filter((file) => file.endsWith('.html'));
const stylesheets = files.filter((file) => file.endsWith('.css'));

const errors = [];
const titles = new Map();
// Page URL to its hreflang links, for the check that they point at each other.
const alternatesByUrl = new Map();

const LANGUAGES = ['en', 'pt-BR'];
const ENGLISH = 'en';
const PORTUGUESE_ROUTE = /^\/pt-br(\/|$)/;
// One file with both languages, so it has no translation to link to.
const UNTRANSLATED = new Set(['404.html']);

const decode = (text) =>
  text
    .replace(/&#(x?)([\da-f]+);/gi, (_, hex, code) => String.fromCodePoint(parseInt(code, hex ? 16 : 10)))
    .replaceAll('&quot;', '"')
    .replaceAll('&lt;', '<')
    .replaceAll('&gt;', '>')
    .replaceAll('&amp;', '&');

const readTags = (html) =>
  [...html.matchAll(/<([a-z][\w-]*)((?:\s+[^\s"'<>/=]+(?:\s*=\s*(?:"[^"]*"|'[^']*'|[^\s"'<>]+))?)*)\s*\/?>/gi)].map(
    ([, name, attributes]) => ({
      name: name.toLowerCase(),
      attributes: Object.fromEntries(
        [...attributes.matchAll(/([^\s"'<>/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'<>]+)))?/g)].map(
          ([, key, double, single, bare]) => [key.toLowerCase(), decode(double ?? single ?? bare ?? '')],
        ),
      ),
    }),
  );

const cssUrls = (css) => [...css.matchAll(/url\(\s*(?:"([^"]*)"|'([^']*)'|([^)"'\s]+))\s*\)/g)].map((m) => m[1] ?? m[2] ?? m[3]);

const srcsetUrls = (srcset) =>
  srcset
    .split(/,\s+/)
    .map((entry) => entry.trim().split(/\s+/)[0])
    .filter(Boolean);

const isFile = (path) => existsSync(path) && statSync(path).isFile();

function checkTarget(from, base, target) {
  if (!URL.canParse(target, base)) {
    errors.push(`${from}: "${target}" is not a valid URL`);
    return;
  }
  const url = new URL(target, base);
  if (url.origin !== ORIGIN) return;
  const path = join(dist, decodeURIComponent(url.pathname));
  if (![path, `${path}.html`, join(path, 'index.html')].some(isFile)) {
    errors.push(`${from}: "${target}" does not exist in dist`);
  }
}

if (pages.length === 0) errors.push('dist has no HTML pages');

for (const file of pages) {
  const name = relative(dist, file);
  const base = `${ORIGIN}/${name}`;
  const source = readFileSync(file, 'utf8').replace(/<!--[\s\S]*?-->/g, '');

  for (const [, attributes, body] of source.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
    if (!attributes.includes('application/ld+json')) continue;
    try {
      JSON.parse(body);
    } catch (error) {
      errors.push(`${name}: JSON-LD does not parse: ${error.message}`);
    }
  }

  const inlineCss = [...source.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/gi)].map((match) => match[1]);
  const tags = readTags(source.replace(/(<(script|style)\b[^>]*>)[\s\S]*?<\/\2>/gi, '$1'));

  // An SVG can hold its own <title>, so only the head counts.
  const head = source.split(/<\/head>|<body\b/i)[0];
  const title = decode(head.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? '').trim();
  if (!title) errors.push(`${name}: no title`);
  else if (titles.has(title)) errors.push(`${name}: same title as ${titles.get(title)}: "${title}"`);
  else titles.set(title, name);

  const hasDescription = tags.some(
    ({ name: tag, attributes }) => tag === 'meta' && attributes.name === 'description' && attributes.content?.trim(),
  );
  if (!hasDescription) errors.push(`${name}: no meta description`);

  const url = new URL(name.replace(/(^index)?\.html$/, ''), ORIGIN).href;
  const canonical = tags.find(({ name: tag, attributes }) => tag === 'link' && attributes.rel === 'canonical');
  if (canonical?.attributes.href !== url) {
    errors.push(`${name}: canonical URL is ${canonical?.attributes.href ?? 'missing'}, expected ${url}`);
  }

  const lang = tags.find((tag) => tag.name === 'html')?.attributes.lang;
  const expectedLang = PORTUGUESE_ROUTE.test(new URL(url).pathname) ? 'pt-BR' : ENGLISH;
  if (lang !== expectedLang) errors.push(`${name}: lang is ${lang ?? 'missing'}, expected ${expectedLang}`);

  if (!UNTRANSLATED.has(name)) {
    const alternates = new Map(
      tags
        .filter(({ name: tag, attributes }) => tag === 'link' && attributes.rel === 'alternate' && attributes.hreflang)
        .map(({ attributes }) => [attributes.hreflang, attributes.href]),
    );
    alternatesByUrl.set(url, { name, alternates });
    for (const language of [...LANGUAGES, 'x-default']) {
      if (!alternates.has(language)) errors.push(`${name}: no hreflang alternate for ${language}`);
    }
    if (alternates.has(expectedLang) && alternates.get(expectedLang) !== url) {
      errors.push(`${name}: the ${expectedLang} alternate is ${alternates.get(expectedLang)}, expected this page`);
    }
    if (alternates.get('x-default') !== alternates.get(ENGLISH)) {
      errors.push(`${name}: the x-default alternate is not the English page`);
    }
  }

  const image = tags.find(({ name: tag, attributes }) => tag === 'meta' && attributes.property === 'og:image');
  if (!image?.attributes.content) errors.push(`${name}: no og:image`);

  const headings = tags.filter((tag) => tag.name === 'h1').length;
  if (headings !== 1) errors.push(`${name}: ${headings} h1 elements, expected 1`);

  const targets = inlineCss.flatMap(cssUrls);
  if (image?.attributes.content) targets.push(image.attributes.content);
  for (const { name: tag, attributes } of tags) {
    if (tag === 'img' && !('alt' in attributes)) {
      errors.push(`${name}: image without an alt attribute: ${attributes.src ?? '(no src)'}`);
    }
    for (const key of ['href', 'src', 'poster']) {
      if (key in attributes) targets.push(attributes[key]);
    }
    if (attributes.srcset) targets.push(...srcsetUrls(attributes.srcset));
    if (attributes.style) targets.push(...cssUrls(attributes.style));
  }
  for (const target of new Set(targets)) checkTarget(name, base, target);
}

for (const [url, { name, alternates }] of alternatesByUrl) {
  for (const [language, target] of alternates) {
    if (language === 'x-default' || target === url) continue;
    const other = alternatesByUrl.get(target);
    if (!other) errors.push(`${name}: the ${language} alternate ${target} is not a translated page`);
    else if (![...other.alternates.values()].includes(url)) {
      errors.push(`${name}: ${other.name} does not link back to it with hreflang`);
    }
  }
}

for (const file of stylesheets) {
  const name = relative(dist, file);
  for (const target of new Set(cssUrls(readFileSync(file, 'utf8')))) checkTarget(name, `${ORIGIN}/${name}`, target);
}

if (errors.length > 0) {
  console.error(`${errors.length} ${errors.length === 1 ? 'problem' : 'problems'} in dist:`);
  for (const error of errors) console.error(`  ${error}`);
  process.exit(1);
}
console.log(`Checked ${pages.length} pages in dist. No problems.`);
