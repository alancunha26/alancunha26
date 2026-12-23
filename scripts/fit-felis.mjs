// Draws a sitting cat on real stars around HD 85951, the star the IAU named Felis.
// Reads the Yale Bright Star Catalogue (public domain) and writes src/data/felis.json.
// Run: node scripts/fit-felis.mjs
import { writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';

const CATALOGUE = 'http://tdc-www.harvard.edu/catalogs/bsc5.dat.gz';
const FELIS_HD = 85951;
const FIELD_DEGREES = 24;

const response = await fetch(CATALOGUE);
if (!response.ok) throw new Error(`${CATALOGUE} answered ${response.status}`);
const lines = gunzipSync(Buffer.from(await response.arrayBuffer())).toString('latin1').split('\n');

const catalogue = lines.flatMap((line) => {
  if (!line.slice(75, 77).trim()) return [];
  const number = (from, to) => Number(line.slice(from, to));
  const sign = line[83] === '-' ? -1 : 1;
  return {
    hd: number(25, 31),
    ra: 15 * (number(75, 77) + number(77, 79) / 60 + number(79, 83) / 3600),
    dec: sign * (number(84, 86) + number(86, 88) / 60 + number(88, 90) / 3600),
    magnitude: number(102, 107),
    colour: line.slice(109, 114).trim() ? number(109, 114) : 0.6,
  };
});

const felis = catalogue.find((star) => star.hd === FELIS_HD);
const RADIANS = Math.PI / 180;

// Gnomonic projection centred on Felis, in degrees. East is left, as seen from the ground.
const project = ({ ra, dec }) => {
  const [a, d, d0] = [(ra - felis.ra) * RADIANS, dec * RADIANS, felis.dec * RADIANS];
  const depth = Math.sin(d0) * Math.sin(d) + Math.cos(d0) * Math.cos(d) * Math.cos(a);
  if (depth <= 0.2) return null;
  return {
    x: -(Math.cos(d) * Math.sin(a)) / depth / RADIANS,
    y: -(Math.cos(d0) * Math.sin(d) - Math.sin(d0) * Math.cos(d) * Math.cos(a)) / depth / RADIANS,
  };
};

const field = catalogue.flatMap((star) => {
  const point = project(star);
  return point && Math.hypot(point.x, point.y) < FIELD_DEGREES ? { ...star, ...point } : [];
});

// A cat sitting in profile and looking left. Units are arbitrary, y grows downwards.
const cat = {
  eye: [-3.1, -5.6],
  nose: [-4.9, -4.6],
  brow: [-3.9, -7.2],
  frontEar: [-3.5, -9.6],
  crown: [-2.2, -7.6],
  backEar: [-0.7, -9.3],
  nape: [-0.5, -5.8],
  back: [2.6, -1.6],
  rump: [4.4, 3.6],
  tail: [8.2, 4.4],
  tailTip: [10.2, 1.2],
  haunch: [2.4, 6],
  paw: [-3.3, 6],
  chest: [-2.4, -0.4],
};
const edges = [
  ['nose', 'brow'], ['brow', 'frontEar'], ['frontEar', 'crown'], ['crown', 'backEar'], ['backEar', 'nape'],
  ['nape', 'back'], ['back', 'rump'], ['rump', 'tail'], ['tail', 'tailTip'], ['rump', 'haunch'],
  ['haunch', 'paw'], ['paw', 'chest'], ['chest', 'nose'],
];
const names = Object.keys(cat);

// A seeded generator, so a second run writes the same file.
let seed = 85951;
const random = () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

const fit = (angle, scale, stretch, stopAt) => {
  const [cos, sin] = [Math.cos(angle) * scale, Math.sin(angle) * scale];
  const place = ([x, y]) => [x * stretch * cos - y * sin, x * stretch * sin + y * cos];
  const [ex, ey] = place(cat.eye);
  const used = new Set([FELIS_HD]);
  const stars = { eye: felis };
  let cost = 0;
  for (const name of names) {
    if (name === 'eye') continue;
    const [px, py] = place(cat[name]);
    let best = null;
    let bestCost = Infinity;
    for (const star of field) {
      if (used.has(star.hd)) continue;
      const miss = Math.hypot(star.x - (px - ex), star.y - (py - ey)) / scale;
      const starCost = miss * miss + 0.03 * Math.max(0, star.magnitude - 4);
      if (starCost < bestCost) [best, bestCost] = [star, starCost];
    }
    used.add(best.hd);
    stars[name] = best;
    cost += bestCost;
    if (cost > stopAt) return null;
  }
  return { cost, stars, angle, scale, stretch };
};

let best = { cost: Infinity };
for (let i = 0; i < 400_000; i++) {
  const candidate = fit((random() - 0.5) * 1.1, 0.75 + random() * 1.1, 0.8 + random() * 0.5, best.cost);
  if (candidate) best = candidate;
}

const round = (value) => Math.round(value * 1000) / 1000;
const [cos, sin] = [Math.cos(-best.angle), Math.sin(-best.angle)];
const upright = ({ x, y }) => [round(x * cos - y * sin), round(x * sin + y * cos)];

const figure = names.map((name) => best.stars[name].hd);
const stars = field
  .sort((a, b) => a.magnitude - b.magnitude)
  .map((star) => [...upright(star), star.magnitude, star.colour, star.hd]);
const indexOf = (name) => stars.findIndex((star) => star[4] === best.stars[name].hd);

writeFileSync(
  new URL('../src/data/felis.json', import.meta.url),
  JSON.stringify({
    source: CATALOGUE,
    columns: ['x', 'y', 'magnitude', 'b-v', 'hd'],
    eye: indexOf('eye'),
    edges: edges.map(([from, to]) => [indexOf(from), indexOf(to)]),
    stars,
  }) + '\n',
);
console.log(`cost ${best.cost.toFixed(2)}, tilt ${(best.angle / RADIANS).toFixed(1)} deg, ${stars.length} stars`);
console.log(figure.join(' '));
