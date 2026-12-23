import { Shape } from 'three';
import { dice } from './dice';
import { Kit } from './kit';
import { color } from './palette';
import { stops } from './places';
import { icons, sakura, house, lamp, bush } from './props';

const red = '#f64958';
const enamel = '#fff6de';
const gold = '#ffb44a';
const tau = 2 * Math.PI;

export function rocketBody() {
  const k = new Kit();
  k.lathe(
    [
      [0, -0.98],
      [0.42, -0.98],
      [0.59, -0.68],
      [0.72, -0.22],
      [0.74, 0.04],
      [0.7, 0.46],
      [0.6, 0.78],
      [0.46, 1.03],
    ],
    enamel,
    {},
    48,
  );
  k.lathe(
    [
      [0.46, 1.03],
      [0.32, 1.24],
      [0.16, 1.41],
      [0.05, 1.49],
      [0, 1.5],
    ],
    red,
    {},
    48,
  );
  k.lathe(
    [
      [0.512, 0.97],
      [0.468, 1.05],
    ],
    gold,
    {},
    48,
  );
  k.lathe(
    [
      [0.48, -0.89],
      [0.607, -0.67],
      [0.64, -0.56],
    ],
    red,
    {},
    48,
  );
  k.lathe(
    [
      [0.46, -1.19],
      [0.35, -1.04],
      [0.38, -0.92],
    ],
    color.steel,
  );
  k.drum(0.41, 0.09, gold, { at: [0, -1, 0] });
  k.ring(0.45, 0.046, color.night, { at: [0, -1.2, 0], turn: [Math.PI / 2, 0, 0] });
  for (const side of [-1, 1]) {
    const fin = new Shape();
    fin.moveTo(0.48, -0.84);
    fin.bezierCurveTo(0.93, -0.89, 0.88, -1.42, 1.03, -1.41);
    fin.bezierCurveTo(1.15, -1.41, 1.14, -0.21, 0.64, -0.115);
    fin.lineTo(0.48, -0.84);
    k.within({ turn: [0, side < 0 ? Math.PI : 0, 0] }, () => {
      k.cut(fin, 0.26, red, { at: [0, 0, -0.13] });
      k.ball(0.075, gold, { at: [1.025, -1.38, 0], glow: 1 });
    });
  }
  k.within({ at: [0, 0.2, 0.64], turn: [Math.PI / 2, 0, 0] }, () => {
    k.drum(0.5, 0.13, color.slate, {}, { sides: 40 });
    k.drum(0.405, 0.15, '#142448', { glow: 1 }, { sides: 40 });
    k.ring(0.442, 0.065, gold, { at: [0, 0.14, 0], turn: [Math.PI / 2, 0, 0] });
    for (let j = 0; j < 8; j++)
      k.ball(0.021, enamel, { at: [0.44 * Math.cos((j * tau) / 8), 0.203, 0.44 * Math.sin((j * tau) / 8)] }, 8);
  });
  for (let i = -2; i <= 2; i++)
    k.ball(0.024, color.steel, { at: [0.645 * Math.sin(i * 0.39), -0.48, 0.645 * Math.cos(i * 0.39)] }, 8);
  k.within({ at: [0, -0.735, 0.62], size: 0.22 }, () => k.cut(icons.paw(), 0.04, enamel));
  return k.build();
}

export function jet() {
  const k = new Kit();
  k.lathe(
    [
      [0, -1.55],
      [0.23, -0.81],
      [0.39, -0.33],
      [0.37, 0],
    ],
    '#ff6842',
    { glow: 1 },
  );
  k.lathe(
    [
      [0, -1.14],
      [0.21, -0.62],
      [0.28, 0],
    ],
    '#ffda60',
    { at: [0, 0, 0.16], glow: 1 },
  );
  k.lathe(
    [
      [0, -0.68],
      [0.155, -0.27],
      [0.18, 0],
    ],
    '#fffdd5',
    { at: [0, 0, 0.31], glow: 1 },
  );
  return k.build();
}

const stone = [
  ['#8972d8', '#c7adff', '#66549f'],
  ['#319f9d', '#98f9df', '#40769c'],
  ['#5180cd', '#8bddff', '#4347a0'],
  ['#e98849', '#ffd083', '#b95e59'],
  ['#ce5d97', '#ffb4cd', '#854084'],
] as const;

export function smallWorld(index: number) {
  const k = new Kit();
  const random = dice(3241 + index);
  const [soil, light, shadow] = stone[index]!;
  const radius = 1.66;
  k.ball(radius, soil, { part: 47 }, 64);
  for (let i = 0; i < 64; i++) {
    const r = random.between(0.058, 0.314);
    k.within({ turn: [random.between(0.48, Math.PI - 0.12), 0, random.between(-Math.PI, Math.PI)] }, () => {
      k.disc(r, shadow, { at: [0, radius + 0.018, 0], part: 47 }, { bend: (r * r) / 3.35 });
      k.ring(r, 0.018, light, { part: 47, at: [0, radius + 0.01 - (r * r) / 3.35, 0], turn: [Math.PI / 2, 0, 0] });
    });
  }
  k.within({ at: [0, radius, 0] }, () => {
    k.drum(0.84, 0.38, shadow, { at: [0, -0.3, 0] });
    k.drum(0.87, 0.08, light, { at: [0, 0.08, 0] });
    k.drum(0.81, 0.032, '#30335b', { at: [0, 0.16, 0] });
    k.within({ at: [0, 0.18, 0], size: 0.625 }, () => stops[index]!.building(k, random));
    for (let i = 0; i < 18; i++)
      k.ball(
        0.031,
        color.lamp,
        { at: [0.83 * Math.cos((i * tau) / 18), 0.17, 0.83 * Math.sin((i * tau) / 18)], glow: 1 },
        8,
      );
  });
  for (let i = 0; i < 13; i++) {
    const a = 0.65 + (i * (tau - 1.3)) / 12;
    k.within({ turn: [0, 0, a] }, () => {
      k.within({ at: [0, radius - 0.034, 0] }, () => {
        if (i === 0 || i === 12 || i === 5 || i === 7) {
          if (index === 4 || index === 1 || i === 0) sakura(k, random, random.between(0.64, 0.94));
          else {
            k.drum(0.16, 0.28, shadow, {});
            k.dome(0.2, light, { at: [0, 0.26, 0] });
            k.ring(0.165, 0.025, gold, { at: [0, 0.2, 0], turn: [Math.PI / 2, 0, 0] });
            k.drum(0.018, 0.24, enamel, { at: [0, 0.45, 0] });
            k.ball(0.05, color.red, { at: [0, 0.7, 0], glow: 0.72 });
          }
        } else if (i % 2) {
          k.within({ size: 0.34, at: [0, -0.015, 0] }, () =>
            house(k, random, { floors: random.pick([1, 2]), roof: shadow, wall: light }),
          );
        } else {
          if (index === 3 || index === 0) k.within({ size: 0.4 }, () => lamp(k, 1.18, gold));
          else bush(k, random, 0.17);
        }
      });
    });
  }
  if (index % 2 === 0)
    k.within({ turn: [0.23, 0, 0.57] }, () => {
      for (const [r, w] of [
        [2.33, 0.035],
        [2.45, 0.2],
        [2.76, 0.051],
      ] as const)
        k.lathe(
          [
            [r, 0],
            [r + w, 0],
          ],
          index ? light : gold,
          { glow: 1 },
          96,
        );
    });
  for (let j = 0; j < 8; j++) {
    k.within({ turn: [random.between(0.5, 2.5), 0, random.between(-2.9, 2.9)] }, () => {
      k.puff(0.19, light, { at: [0, 1.79, 0], size: [1.56, 0.58, 0.81] });
      k.puff(0.125, light, { at: [0.255, 1.76, 0], size: [1.7, 0.63, 0.8] });
    });
  }
  return k.build();
}
