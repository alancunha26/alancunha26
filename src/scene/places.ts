import type { World } from '../data/models';
import { Shape } from 'three';
import { FLOOR, type Spot } from './globe';
import type { Dice } from './dice';
import type { Kit } from './kit';
import { color, neon } from './palette';
import { awning, book, bulbs, bush, house, icons, lamp, lantern, mug, plant, sakura, sign, windowAt, type Icon } from './props';

const TAU = Math.PI * 2;
const upright: Spot = [Math.PI / 2, 0, 0];

const TERRACE = 40;

/** A raised round floor, so a flat scene can sit on a small round planet. */
const terrace = (kit: Kit, radius: number, floor: string, rim: string = color.mist) => {
  kit.drum(radius + 0.08, 0.95, color.stone, { at: [0, -0.75, 0] }, { sides: 44 });
  kit.drum(radius + 0.14, 0.1, rim, { at: [0, 0.16, 0] }, { sides: 44 });
  kit.drum(radius, 0.05, floor, { at: [0, 0.23, 0], part: TERRACE }, { sides: 44 });
};

export const observatory = (kit: Kit, dice: Dice) => {
  terrace(kit, 2.75, '#59639a');
  for (const radius of [1.05, 1.9]) kit.ring(radius, 0.022, color.blue, { at: [0, FLOOR, 0.1], turn: upright });
  for (let i = 0; i < 12; i++) {
    const angle = (i / 12) * TAU;
    kit.box([0.05, 0.02, 0.28], color.blue, { at: [Math.sin(angle) * 1.48, FLOOR, 0.1 + Math.cos(angle) * 1.48], turn: [0, angle, 0] });
  }

  kit.within({ at: [-1.15, FLOOR, -0.95] }, () => {
    kit.drum(1.28, 0.16, color.stone, {}, { sides: 32 });
    kit.drum(1.16, 1.42, color.paper, { at: [0, 0.16, 0] }, { sides: 32 });
    kit.drum(1.24, 0.13, color.violet, { at: [0, 1.5, 0] }, { sides: 32 });
    kit.drum(1.19, 0.07, color.blue, { at: [0, 0.98, 0] }, { sides: 32 });
    for (const angle of [-1.25, -0.72, 0.72, 1.25])
      kit.within({ turn: [0, angle, 0] }, () => {
        kit.drum(0.2, 0.08, color.mist, { at: [0, 0.68, 1.14], turn: upright });
        kit.drum(0.145, 0.1, color.lamp, { at: [0, 0.68, 1.15], turn: upright, glow: 1 });
      });
    kit.box([0.56, 0.94, 0.14], color.violet, { at: [0, 0.16, 1.12] });
    kit.box([0.42, 0.84, 0.18], color.slate, { at: [0, 0.16, 1.12] });
    kit.ball(0.035, color.yellow, { at: [0.13, 0.56, 1.23], glow: 1 });
    kit.within({ at: [0, 1.32, 1.24] }, () => sign(kit, 'moon', color.yellow, 0.36));

    kit.within({ at: [0, 1.63, 0], turn: [0, 0.62, 0] }, () => {
      kit.dome(1.18, '#7f9ff0', {}, 36);
      for (const angle of [-0.5, 0, 0.5, 1, 1.5, 2.1, 2.6])
        kit.within({ turn: [0, angle, 0] }, () => kit.ring(1.185, 0.014, '#5f7fd6', { part: 38 }, Math.PI));
      const slit = new Shape();
      slit.absarc(0, 0, 1.235, 0.5, 1.75, false);
      slit.absarc(0, 0, 0.4, 1.75, 0.5, true);
      kit.cut(slit, 0.56, color.night, { at: [0.28, 0, 0], turn: [0, -Math.PI / 2, 0] });
      for (const x of [-0.31, 0.31]) {
        const rail = new Shape();
        rail.absarc(0, 0, 1.29, 0.46, 1.8, false);
        rail.absarc(0, 0, 1.12, 1.8, 0.46, true);
        kit.cut(rail, 0.07, color.paper, { at: [x + 0.035, 0, 0], turn: [0, -Math.PI / 2, 0] });
      }
      kit.within({ at: [0, 0.38, 0.2], turn: [0.86, 0, 0] }, () => {
        kit.drum(0.23, 1.05, color.paper, {});
        kit.drum(0.27, 0.13, color.violet, { at: [0, 0.94, 0] });
        kit.drum(0.29, 0.34, color.paper, { at: [0, 1.07, 0] });
        kit.drum(0.31, 0.07, color.violet, { at: [0, 1.38, 0] });
        kit.disc(0.25, color.cyan, { at: [0, 1.456, 0], glow: 1 });
      });
    });
  });

  kit.within({ at: [1.62, FLOOR, -1.25] }, () => {
    kit.drum(0.42, 0.7, color.stone, {}, { top: 0.3 });
    kit.drum(0.1, 0.55, color.mist, { at: [0, 0.7, 0] });
    kit.within({ at: [0, 1.36, 0], turn: [0.75, 0.35, 0] }, () => {
      kit.lathe([[0.02, 0], [0.42, 0.06], [0.74, 0.22], [0.96, 0.46], [0.9, 0.46], [0.7, 0.27], [0.4, 0.12], [0.02, 0.07]], color.paper, {}, 32);
      for (const angle of [0, TAU / 3, (2 * TAU) / 3])
        kit.tube([[Math.sin(angle) * 0.8, 0.34, Math.cos(angle) * 0.8], [Math.sin(angle) * 0.1, 0.92, Math.cos(angle) * 0.1]], 0.02, color.steel, {}, 5);
      kit.drum(0.1, 0.16, color.red, { at: [0, 0.88, 0], glow: 0.72 });
    });
  });

  kit.within({ at: [1.72, FLOOR, 0.62], turn: [0, -0.7, 0] }, () => {
    for (const angle of [0.4, 0.4 + TAU / 3, 0.4 + (2 * TAU) / 3])
      kit.tube([[0, 0.9, 0], [Math.sin(angle) * 0.36, 0, Math.cos(angle) * 0.36]], 0.03, color.wood, {}, 6);
    kit.ball(0.09, color.steel, { at: [0, 0.94, 0] });
    kit.within({ at: [0, 0.98, 0], turn: [-0.95, 0, 0] }, () => {
      kit.drum(0.1, 0.5, color.red, { at: [0, -0.42, 0] });
      kit.drum(0.13, 0.5, color.red, { at: [0, 0.08, 0] });
      kit.drum(0.15, 0.07, color.yellow, { at: [0, 0.54, 0] });
      kit.drum(0.14, 0.06, color.yellow, { at: [0, 0.06, 0] });
      kit.drum(0.055, 0.12, color.ink, { at: [0, -0.52, 0] });
    });
  });

  for (let i = 0; i < 9; i++) {
    const angle = 1.95 + (i / 8) * 2.4;
    kit.within({ at: [Math.sin(angle) * 2.6, FLOOR, Math.cos(angle) * 2.6], turn: [0, angle, 0] }, () => {
      kit.box([0.07, 0.5, 0.07], color.paper);
      if (i < 8) kit.box([0.78, 0.045, 0.045], color.paper, { at: [0.36 * Math.cos(0.15), 0.42, 0.06], turn: [0, 0.15, 0] });
    });
  }
  kit.within({ at: [-2.2, FLOOR, 0.72] }, () => lamp(kit, 1.5));
  plant(kit, [-0.18, FLOOR, 0.02], 0.44);
  plant(kit, [2.35, FLOOR, -0.2], 0.5);
  mug(kit, [-0.62, FLOOR, 1.72], color.pink);
  book(kit, [0.44, 0.09, 0.34], color.violet, { at: [-0.98, FLOOR, 1.52], turn: 0.4 });
  book(kit, [0.4, 0.08, 0.3], color.cyan, { at: [-0.97, FLOOR + 0.09, 1.5], turn: 0.05 });
  kit.within({ at: [-2.35, 0, 1.75] }, () => bush(kit, dice, 0.32));
  kit.within({ at: [2.5, 0, 1.5] }, () => bush(kit, dice, 0.36));
  for (let i = 0; i < 3; i++) kit.box([1.3 + i * 0.24, 0.1, 0.24], color.mist, { at: [0, 0.14 - i * 0.12, 2.88 + i * 0.2] });
};

/** Sloparty: a room for friends, with a screen for each of them. */
export const party = (kit: Kit, dice: Dice) => {
  terrace(kit, 2.5, '#4b4a86', color.pink);
  const tile = 0.5;
  for (let x = -2; x <= 2; x++)
    for (let z = -1; z <= 2; z++) {
      const lit = (x + z + 10) % 2 === 0;
      kit.box([tile - 0.03, 0.05, tile - 0.03], lit ? neon[(x * 2 + z * 3 + 24) % 6]! : '#39396f', {
        at: [x * tile, FLOOR, 0.35 + z * tile],
        glow: lit ? 0.55 + ((x + z * 2 + 8) % 5) * 0.08 : 0,
      });
    }

  kit.within({ at: [0, FLOOR, -1.25] }, () => {
    kit.box([3, 0.24, 1.3], color.plum);
    kit.box([3.06, 0.06, 1.36], color.violet, { at: [0, 0.22, 0] });
    for (let i = 0; i < 9; i++) kit.ball(0.05, color.lamp, { at: [-1.36 + i * 0.34, 0.14, 0.67], glow: 0.55 + (i % 3) * 0.12 });
    kit.within({ at: [0, 0.28, -0.08] }, () => {
      for (const x of [-0.5, 0.5]) kit.drum(0.09, 0.2, color.bark, { at: [x, 0, 0] }, { top: 0.13, sides: 10 });
      kit.box([1.72, 1.36, 0.72], '#c98aa6', { at: [0, 0.18, 0] });
      kit.box([1.56, 1.2, 0.06], '#8f5b80', { at: [0, 0.26, 0.36] });
      kit.box([1.18, 0.98, 0.08], color.night, { at: [-0.13, 0.37, 0.37] });
      kit.within({ at: [-0.13, 0.84, 0.46], size: [0.86, 0.86, 1] }, () => kit.cut(icons.cat(), 0.03, color.cyan, { glow: 1 }));
      kit.within({ at: [-0.13, 0.66, 0.46] }, () => kit.cut(smile(), 0.03, color.pink, { glow: 1 }));
      for (const [y, tone] of [[1.18, color.yellow], [0.96, color.mint]] as const)
        kit.drum(0.085, 0.08, tone, { at: [0.63, y, 0.38], turn: upright });
      for (let i = 0; i < 4; i++) kit.box([0.2, 0.03, 0.03], color.bark, { at: [0.63, 0.44 + i * 0.09, 0.39] });
      for (const side of [-1, 1]) {
        kit.tube([[side * 0.08, 1.54, 0], [side * 0.34, 1.88, 0], [side * 0.52, 2.14, 0]], 0.02, color.mist, {}, 5);
        kit.ball(0.07, color.red, { at: [side * 0.52, 2.16, 0], glow: 0.7 });
      }
    });
    for (const side of [-1, 1])
      kit.within({ at: [side * 1.24, 0.28, 0.1], turn: [0, side * -0.22, 0] }, () => {
        kit.box([0.52, 1.12, 0.46], color.slate);
        for (const [y, r] of [[0.32, 0.19], [0.8, 0.14]] as const) {
          kit.ring(r, 0.03, side < 0 ? color.cyan : color.pink, { at: [0, y, 0.24], glow: 1 });
          kit.drum(r * 0.8, 0.03, color.steel, { at: [0, y, 0.22], turn: upright });
          kit.ball(r * 0.34, color.mist, { at: [0, y, 0.25] });
        }
      });
  });

  const screens = [
    { at: [-1.86, FLOOR, 0.32], turn: 0.75, icon: 'heart', tone: color.pink },
    { at: [1.88, FLOOR, 0.3], turn: -0.72, icon: 'star', tone: color.yellow },
    { at: [1.62, FLOOR, 1.42], turn: -0.95, icon: 'fish', tone: color.mint },
  ] as const;
  for (const { at, turn, icon, tone } of screens)
    kit.within({ at, turn: [-0.14, turn, 0] }, () => {
      kit.box([0.46, 0.84, 0.08], color.paper);
      kit.box([0.38, 0.7, 0.04], color.night, { at: [0, 0.07, 0.04] });
      kit.within({ at: [0, 0.48, 0.07], size: [0.28, 0.28, 1] }, () => kit.cut(icons[icon as Icon](), 0.025, tone, { glow: 1 }));
      for (let i = 0; i < 2; i++) kit.box([0.26 - i * 0.08, 0.035, 0.03], tone, { at: [0, 0.22 - i * 0.07, 0.065], glow: 1 });
      kit.box([0.2, 0.05, 0.28], color.steel, { at: [0, 0, -0.1] });
    });

  const posts: Spot[] = [[-2.25, FLOOR, -0.7], [-1.95, FLOOR, 1.5], [2.25, FLOOR, -0.7]];
  for (const [x, y, z] of posts) {
    kit.drum(0.04, 2.35, color.mist, { at: [x, y, z] });
    kit.ball(0.09, color.yellow, { at: [x, y + 2.38, z], glow: 1 });
  }
  bulbs(kit, [-2.25, 2.55, -0.7], [-1.95, 2.55, 1.5], 0.32, 8);
  bulbs(kit, [-2.25, 2.6, -0.7], [2.25, 2.6, -0.7], 0.42, 14);

  const present = (at: Spot, size: number, tone: string, ribbon: string) =>
    kit.within({ at, turn: [0, dice.between(-0.5, 0.5), 0] }, () => {
      kit.box([size, size * 0.8, size], tone);
      kit.box([size * 1.02, size * 0.82, size * 0.18], ribbon);
      kit.box([size * 0.18, size * 0.82, size * 1.02], ribbon);
      for (const x of [-1, 1]) kit.ring(size * 0.15, size * 0.045, ribbon, { at: [x * size * 0.15, size * 0.94, 0] });
    });
  present([-1.5, FLOOR, 1.82], 0.36, color.violet, color.yellow);
  present([-1.1, FLOOR, 2.0], 0.26, color.cyan, color.red);
};

const smile = () => {
  const shape = new Shape();
  shape.absarc(0, 0.1, 0.17, Math.PI + 0.35, TAU - 0.35, false);
  shape.absarc(0, 0.1, 0.125, TAU - 0.35, Math.PI + 0.35, true);
  return shape;
};

/** Dotfiles: the desk where it all runs, on a rooftop, with a cat on the keyboard. */
export const flat = (kit: Kit, dice: Dice) => {
  const [width, depth, wall] = [4, 3.1, 2.35];
  kit.box([width + 0.3, 0.98, depth + 0.3], '#6f78b4', { at: [0, -0.76, 0] });
  kit.box([width + 0.42, 0.1, depth + 0.42], color.mist, { at: [0, 0.14, 0] });
  for (let i = 0; i < 8; i++)
    kit.box([width, 0.05, depth / 8 - 0.02], i % 2 ? '#94705f' : '#a57e69', { at: [0, FLOOR - 0.05, -depth / 2 + (depth / 8) * (i + 0.5)], part: 35 + (i % 2) * 0.3 });

  kit.within({ at: [0, FLOOR, 0] }, () => {
    kit.box([width, wall, 0.14], '#5b62a5', { at: [0, 0, -depth / 2] });
    kit.box([0.14, wall, depth], '#676fb5', { at: [-width / 2, 0, 0] });
    kit.box([width + 0.2, 0.09, 0.22], color.paper, { at: [0, wall, -depth / 2] });
    kit.box([0.22, 0.09, depth - 0.11], color.paper, { at: [-width / 2, wall, 0.11] });
    for (const y of [0.3, 1.35])
      for (const x of [-1.45, -0.5, 0.5, 1.45]) windowAt(kit, dice, [x, y, -depth / 2 - 0.07], Math.PI, [0.44, 0.56]);
    for (const z of [-0.8, 0.1, 1]) windowAt(kit, dice, [-width / 2 - 0.07, 0.9, z], -Math.PI / 2, [0.4, 0.62]);
    kit.box([width + 0.2, 0.1, 0.18], color.pink, { at: [0, 1.06, -depth / 2 - 0.05] });
    kit.drum(0.05, wall, color.stone, { at: [width / 2 - 0.12, 0, -depth / 2 - 0.12] });
    kit.box([width, 0.12, 0.05], color.paper, { at: [0, 0, -depth / 2 + 0.09] });
    kit.box([0.05, 0.12, depth], color.paper, { at: [-width / 2 + 0.09, 0, 0] });

    kit.within({ at: [-0.98, 1.12, -depth / 2 + 0.07] }, () => {
      kit.box([1.02, 0.96, 0.08], color.paper);
      kit.box([0.88, 0.82, 0.1], '#2a3a78', { at: [0, 0.07, 0], glow: 1 });
      kit.within({ at: [0.18, 0.62, 0.06], size: [0.34, 0.34, 1] }, () => kit.cut(icons.moon(), 0.02, color.lamp, { glow: 1 }));
      for (const [x, h, w] of [[-0.32, 0.26, 0.2], [-0.12, 0.4, 0.18], [0.1, 0.22, 0.2], [0.31, 0.33, 0.18]] as const) {
        kit.box([w, h, 0.02], '#161a33', { at: [x, 0.07, 0.055], glow: 1 });
        for (let i = 0; i < 3; i++) kit.box([0.035, 0.035, 0.02], color.yellow, { at: [x - 0.04 + (i % 2) * 0.08, 0.13 + i * 0.07, 0.062], glow: i * 0.07 + 0.1 < h ? 1 : 0 });
      }
      kit.box([0.04, 0.82, 0.13], color.paper, { at: [0, 0.07, 0] });
      kit.box([1.14, 0.06, 0.24], color.paper, { at: [0, -0.04, 0.06] });
    });

    kit.within({ at: [0.72, 0, -0.92] }, () => {
      kit.box([2.3, 0.09, 1.02], '#c79a7b', { at: [0, 0.78, 0] });
      for (const x of [-1.05, 1.05]) for (const z of [-0.42, 0.42]) kit.box([0.08, 0.78, 0.08], color.slate, { at: [x, 0, z] });
      kit.box([0.62, 0.6, 0.86], '#a9785f', { at: [0.76, 0.16, 0] });
      for (let i = 0; i < 2; i++) kit.box([0.5, 0.23, 0.04], '#c79a7b', { at: [0.76, 0.2 + i * 0.28, 0.44] });

      const monitor = (x: number, turn: number, wide: number, draw: () => void) =>
        kit.within({ at: [x, 0.87, -0.26], turn: [0, turn, 0] }, () => {
          kit.box([0.34, 0.035, 0.22], color.slate);
          kit.box([0.07, 0.26, 0.06], color.slate, { at: [0, 0, -0.05] });
          kit.box([wide, 0.7, 0.07], color.ink, { at: [0, 0.2, 0] });
          kit.box([wide - 0.07, 0.62, 0.02], color.night, { at: [0, 0.24, 0.036], glow: 1 });
          kit.within({ at: [0, 0.24, 0.048] }, draw);
        });
      const code = (x: number, y: number, rows: number, seed: number) => {
        const tones = [color.violet, color.blue, color.cyan, color.mint, color.pink, color.orange];
        for (let row = 0; row < rows; row++) {
          let at = x + ((row * seed) % 3) * 0.045;
          for (let word = 0; word < 1 + ((row + seed) % 3); word++) {
            const size = 0.05 + ((row * 7 + word * 5 + seed) % 5) * 0.022;
            kit.box([size, 0.022, 0.01], tones[(row + word * 2 + seed) % 6]!, { at: [at + size / 2, y - row * 0.05, 0], glow: 1, part: 39 });
            at += size + 0.025;
          }
        }
      };
      monitor(-0.5, 0.2, 1.12, () => {
        kit.box([0.62, 0.52, 0.006], '#222436', { at: [-0.19, 0.03, 0], glow: 1, part: 39 });
        kit.box([0.34, 0.25, 0.006], '#222436', { at: [0.32, 0.3, 0], glow: 1, part: 39 });
        kit.box([0.34, 0.24, 0.006], '#222436', { at: [0.32, 0.03, 0], glow: 1, part: 39 });
        code(-0.46, 0.49, 9, 4);
        code(0.18, 0.49, 4, 2);
        for (const [i, tone] of [color.red, color.orange, color.yellow, color.mint, color.blue].entries())
          kit.box([0.036, 0.05 + ((i * 3) % 4) * 0.035, 0.012], tone, { at: [0.2 + i * 0.056, 0.06, 0], glow: 1, part: 39 });
      });
      monitor(0.52, -0.26, 0.86, () => {
        for (const [i, tone] of ['#2b2d5e', '#4a3f86', '#7c539f', '#c56f9f'].entries()) kit.box([0.77, 0.15, 0.006], tone, { at: [0, 0.6 - 0.155 * (i + 1), 0], glow: 1, part: 39 });
        kit.within({ at: [0.18, 0.44, 0], size: [0.2, 0.2, 1] }, () => kit.cut(icons.moon(), 0.01, color.lamp, { glow: 1 }));
        kit.within({ at: [-0.14, 0.17, 0], size: [0.34, 0.34, 1] }, () => kit.cut(icons.cat(), 0.012, color.ink, { glow: 1 }));
      });
      kit.box([0.66, 0.04, 0.24], color.slate, { at: [0.12, 0.87, 0.3] });
      for (let row = 0; row < 3; row++)
        for (let key = 0; key < 9; key++)
          kit.box([0.054, 0.02, 0.054], (row + key) % 7 === 0 ? color.pink : color.mist, { at: [-0.16 + key * 0.07, 0.905, 0.23 + row * 0.07], part: 35 + (key % 2) * 0.3 });
      kit.ball(0.07, color.paper, { at: [0.6, 0.89, 0.3], size: [0.75, 0.6, 1.2] });
      mug(kit, [0.96, 0.87, 0.26], color.orange);
    });

    kit.within({ at: [1.72, 0, 0.2] }, () => {
      kit.box([0.34, 0.86, 0.8], color.slate);
      kit.box([0.02, 0.74, 0.68], color.night, { at: [-0.18, 0.06, 0] });
      for (const [y, tone] of [[0.24, color.cyan], [0.62, color.pink]] as const) kit.ring(0.14, 0.03, tone, { at: [-0.2, y, 0.08], turn: [0, Math.PI / 2, 0], glow: 0.9 });
      kit.box([0.26, 0.03, 0.03], color.mint, { at: [0, 0.74, 0.4], glow: 1 });
    });

    kit.within({ at: [-1.42, 0, -0.42], turn: [0, 0.5, 0] }, () => {
      kit.drum(0.42, 0.06, color.wood, {});
      kit.drum(0.11, 1.2, '#d9c2a0', { at: [0, 0.06, 0] });
      for (let i = 0; i < 9; i++) kit.ring(0.112, 0.014, '#b99c7a', { at: [0, 0.16 + i * 0.12, 0], turn: upright });
      kit.drum(0.46, 0.08, color.plum, { at: [0, 1.26, 0] });
      kit.ring(0.42, 0.075, color.violet, { at: [0, 1.36, 0], turn: upright });
      kit.tube([[0.4, 1.26, 0.1], [0.42, 1.0, 0.12], [0.41, 0.82, 0.12]], 0.012, color.paper, {}, 4);
      kit.ball(0.08, color.red, { at: [0.41, 0.76, 0.12] });
    });

    kit.within({ at: [-1.98 + 0.13, 1.42, 0.68], turn: [0, Math.PI / 2, 0] }, () => {
      kit.box([1.15, 0.05, 0.28], '#c79a7b', { at: [0, 0, 0.08] });
      for (const [i, tone] of [color.red, color.cyan, color.yellow, color.violet, color.mint].entries())
        kit.box([0.085, 0.3 + (i % 3) * 0.05, 0.2], tone, { at: [-0.44 + i * 0.095, 0.05, 0.08] });
      plant(kit, [0.32, 0.05, 0.09], 0.3);
    });
    kit.within({ at: [0.98, 1.92, -depth / 2 + 0.1] }, () => sign(kit, 'cat', color.pink, 0.46));
    kit.within({ at: [0.08, 1.86, -depth / 2 + 0.1] }, () => sign(kit, 'star', color.yellow, 0.24));

    kit.drum(0.82, 0.02, color.plum, { at: [0.35, 0, 0.62] }, { sides: 32 });
    kit.drum(0.62, 0.03, '#c98aa6', { at: [0.35, 0, 0.62] }, { sides: 32 });
    kit.drum(0.32, 0.04, color.plum, { at: [0.35, 0, 0.62] }, { sides: 32 });
    kit.within({ at: [-1.35, 0, 1.0] }, () => plant(kit, [0, 0, 0], 0.62));
    kit.ball(0.13, color.cyan, { at: [1.02, 0.15, 1.12] });
    kit.ring(0.132, 0.012, color.paper, { at: [1.02, 0.15, 1.12], turn: [0.6, 0.4, 0] });
  });
  kit.within({ at: [-2.35, 0, 1.9] }, () => bush(kit, dice, 0.34));
  kit.within({ at: [2.5, 0, 1.55] }, () => bush(kit, dice, 0.3));
};

/** Rulebook importers: books go in, linked notes come out. */
export const library = (kit: Kit, dice: Dice) => {
  terrace(kit, 2.5, '#4d6b86', color.yellow);
  const covers = ['#b35c7c', '#5a76c4', '#d08a5c', '#4d9a90', '#8a63b8', '#c4596a', '#5d8fc9'];

  kit.within({ at: [-1.05, FLOOR, -0.95] }, () => {
    let y = 0;
    for (let i = 0; i < 6; i++) {
      const height = [0.46, 0.38, 0.5, 0.34, 0.42, 0.3][i]!;
      book(kit, [1.75 - i * 0.08, height, 1.36 - i * 0.05], covers[i]!, { at: [(i % 2) * 0.08 - 0.04, y, 0], turn: [0.08, -0.12, 0.05, 0.2, -0.06, 0.14][i]! });
      y += height;
    }
    kit.box([0.46, 0.78, 0.08], color.bark, { at: [-0.2, 0, 0.72], turn: [0, 0.08, 0] });
    kit.box([0.36, 0.7, 0.1], color.lamp, { at: [-0.2, 0, 0.725], turn: [0, 0.08, 0], glow: 1 });
    for (const [x, at] of [[-0.42, 1.0], [0.3, 1.0], [-0.3, 1.86], [0.34, 1.88]] as const) {
      kit.drum(0.15, 0.06, color.paper, { at: [x, at, 0.62], turn: upright });
      kit.drum(0.105, 0.09, color.lamp, { at: [x, at, 0.62], turn: upright, glow: 1 });
    }
    kit.within({ at: [0.1, y, -0.1], turn: [0, 0.3, 0] }, () => {
      for (const side of [-1, 1]) kit.box([0.88, 0.05, 1.15], covers[6]!, { at: [side * 0.36, 0.28, 0], turn: [0, 0, side * -0.62], part: 37 });
    });
  });

  kit.within({ at: [0.98, FLOOR, 0.1] }, () => {
    book(kit, [2.3, 0.34, 1.5], covers[4]!, { turn: -0.08 });
    book(kit, [2.1, 0.3, 1.42], covers[3]!, { at: [0.05, 0.34, 0], turn: 0.07 });
  });

  kit.within({ at: [-1.2, FLOOR, 1.12], turn: [0, 0.35, 0] }, () => {
    kit.box([1.24, 0.06, 0.82], color.mist);
    for (let row = 0; row < 3; row++)
      for (let key = 0; key < 10; key++) kit.box([0.085, 0.015, 0.085], color.slate, { at: [-0.47 + key * 0.105, 0.06, -0.16 + row * 0.11], part: 35 + (key % 2) * 0.3 });
    kit.box([0.36, 0.012, 0.2], color.paper, { at: [0, 0.06, 0.26] });
    kit.within({ at: [0, 0.06, -0.4], turn: [-0.3, 0, 0] }, () => {
      kit.box([1.24, 0.82, 0.05], color.mist);
      kit.box([1.14, 0.72, 0.03], color.night, { at: [0, 0.05, 0.02], glow: 1 });
      const line = (x: number, y: number, size: number, tone: string, thick = 0.035) => kit.box([size, thick, 0.012], tone, { at: [x + size / 2, y, 0.038], glow: 1, part: 39 });
      for (const y of [0.64, 0.58]) line(-0.49, y, 0.15, color.pink, 0.024);
      for (const x of [-0.46, -0.4]) kit.box([0.024, 0.15, 0.012], color.pink, { at: [x, 0.54, 0.038], glow: 1, part: 39 });
      line(-0.28, 0.595, 0.44, color.paper, 0.05);
      for (let i = 0; i < 4; i++) {
        line(-0.49, 0.44 - i * 0.09, 0.2 + ((i * 3) % 4) * 0.05, '#7a88cf');
        line(-0.24 + ((i * 3) % 4) * 0.05, 0.44 - i * 0.09, 0.16, color.cyan);
        line(-0.03 + ((i * 3) % 4) * 0.05, 0.44 - i * 0.09, 0.26 - (i % 2) * 0.1, '#7a88cf');
      }
    });
  });

  kit.within({ at: [2.05, FLOOR, 1.22] }, () => {
    kit.drum(0.13, 0.34, color.cream, {});
    kit.ball(0.06, color.yellow, { at: [0, 0.42, 0], size: [0.8, 1.5, 0.8], glow: 0.9 });
    kit.drum(0.21, 0.04, color.yellow, {});
  });
  kit.within({ at: [2.28, FLOOR, -0.92] }, () => lamp(kit, 1.55, color.lamp));
  kit.within({ at: [-2.42, 0, 0.5] }, () => bush(kit, dice, 0.34));
  kit.within({ at: [0.4, 0, 2.62] }, () => bush(kit, dice, 0.28));
};

/** Contact: the cats end the night together under a cherry tree. */
export const picnic = (kit: Kit, dice: Dice) => {
  terrace(kit, 2.9, color.moss, color.paper);
  kit.within({ at: [-1.75, FLOOR, -1.35] }, () => sakura(kit, dice, 3.1));
  kit.within({ at: [2.05, FLOOR, -1.45] }, () => sakura(kit, dice, 2.3));
  for (let x = -5; x <= 5; x++)
    for (let z = -2; z <= 2; z++)
      kit.box([0.4, 0.035, 0.4], (x + z + 20) % 2 ? '#c9677f' : color.cream, { at: [x * 0.4, FLOOR, 0.7 + z * 0.4], part: 35 });
  for (let i = 0; i < 90; i++) {
    const [angle, reach] = [dice.between(0, TAU), Math.sqrt(dice.between(0.05, 1)) * 2.7];
    const [x, z] = [Math.sin(angle) * reach, Math.cos(angle) * reach];
    if (Math.abs(x) < 2.3 && Math.abs(z - 0.7) < 1.1) continue;
    kit.disc(0.07, dice.pick([color.blossom, '#ffd3e4']), { at: [x, FLOOR + 0.004, z], size: [1, 1, 0.6], turn: [0, angle, 0], part: TERRACE }, { sides: 6 });
  }
  kit.within({ at: [2.32, FLOOR, 0.95], turn: [0, -0.35, 0] }, () => {
    kit.drum(0.06, 0.8, color.wood, {});
    kit.box([0.5, 0.36, 0.62], color.red, { at: [0, 0.78, 0] });
    kit.drum(0.25, 0.62, color.red, { at: [0, 1.14, -0.31], turn: upright });
    kit.box([0.36, 0.045, 0.02], color.night, { at: [0, 1.06, 0.315] });
    kit.box([0.03, 0.34, 0.03], color.yellow, { at: [0.27, 1.02, 0.1] });
    kit.box([0.03, 0.13, 0.2], color.yellow, { at: [0.27, 1.26, 0.18] });
    kit.box([0.3, 0.2, 0.02], color.paper, { at: [0.02, 1.08, 0.34], turn: [-0.5, 0, 0.12], glow: 1 });
  });
  for (const x of [-2.45, 0.2, 2.5]) lantern(kit, [x, 1.62 + Math.abs(x) * 0.1, -1.0], 0.17, x ? color.orange : color.pink);
  kit.tube([[-2.6, 2.15, -1.02], [0.2, 1.86, -1.02], [2.7, 2.15, -1.02]], 0.014, color.slate, {}, 4);
};

const platform = (kit: Kit, icon: Icon, tone: string) => {
  kit.box([2.3, 0.62, 0.62], color.stone, { at: [0, -0.4, 0] });
  kit.box([2.36, 0.06, 0.68], color.mist, { at: [0, 0.2, 0] });
  kit.box([2.3, 0.015, 0.08], color.yellow, { at: [0, 0.26, 0.24] });
  for (const x of [-0.95, 0.35]) kit.box([0.06, 1.05, 0.06], color.paper, { at: [x, 0.26, -0.16] });
  kit.box([1.64, 0.07, 0.6], tone, { at: [-0.3, 1.28, -0.04], turn: [0.08, 0, 0] });
  kit.box([0.9, 0.05, 0.2], color.wood, { at: [-0.3, 0.44, -0.14] });
  for (const x of [-0.65, 0.05]) kit.box([0.05, 0.2, 0.16], color.steel, { at: [x, 0.26, -0.14] });
  kit.box([0.06, 1.35, 0.06], color.paper, { at: [0.92, 0.26, 0] });
  kit.within({ at: [0.92, 1.86, 0.06] }, () => sign(kit, icon, tone, 0.44));
};

const layers = (kit: Kit) => {
  for (const [i, tone] of [color.violet, color.blue, color.mint, color.yellow].entries()) {
    kit.box([1.62 - i * 0.08, 0.5, 1.12 - i * 0.05], tone, { at: [(i % 2) * 0.14 - 0.07, 0.06 + i * 0.6, 0], turn: [0, [0.05, -0.09, 0.07, -0.04][i]!, 0] });
    kit.box([1.4, 0.1, 0.95], color.slate, { at: [0, 0.56 + i * 0.6, 0] });
    for (const x of [-0.45, 0, 0.45]) kit.box([0.26, 0.24, 0.05], color.lamp, { at: [x, 0.2 + i * 0.6, 0.57], glow: i === 2 && x === 0 ? 0.8 : 1 });
  }
  kit.box([1.3, 0.08, 0.9], color.paper, { at: [0, 2.44, 0] });
};

const clinic = (kit: Kit, dice: Dice) => {
  house(kit, dice, { width: 1.7, depth: 1.05, floors: 2, wall: color.paper, roof: '#4aa3a0', plain: true });
  kit.box([0.44, 0.6, 0.06], color.cyan, { at: [0, 0.06, 0.53], glow: 1 });
  for (const x of [-0.56, 0.56]) kit.box([0.42, 0.36, 0.06], color.lamp, { at: [x, 0.24, 0.53], glow: 1 });
  awning(kit, 1.6, color.mint, [0, 0.74, 0.53]);
  kit.within({ at: [0, 2.24, 0.02], size: [1.12, 1.12, 1] }, () => kit.cut(icons.tooth(), 0.34, '#ffffff', { at: [0, 0, -0.17] }));
  kit.box([0.08, 0.5, 0.08], color.steel, { at: [0, 1.6, 0] });
};

const warehouse = (kit: Kit, dice: Dice) => {
  kit.box([2, 1.28, 1.15], '#7f9fd0', { at: [0, 0, 0] });
  kit.box([2.1, 0.42, 1.25], color.steel, { at: [0, -0.34, 0] });
  const roof = new Shape();
  roof.absarc(0, -0.5, 0.85, 0.63, Math.PI - 0.63, false);
  kit.cut(roof, 2.12, '#3f6f93', { at: [-1.06, 1.27, 0], turn: [0, Math.PI / 2, 0] });
  for (const x of [-0.5, 0.42]) {
    kit.box([0.78, 0.86, 0.05], color.slate, { at: [x, 0.04, 0.57] });
    if (x < 0) for (let i = 0; i < 6; i++) kit.box([0.72, 0.1, 0.03], color.mist, { at: [x, 0.08 + i * 0.135, 0.6] });
    else kit.box([0.7, 0.78, 0.03], '#ffd9a0', { at: [x, 0.05, 0.59], glow: 1 });
  }
  const crate = (at: Spot, size: number) => {
    kit.box([size, size, size], '#c98f63', { at, turn: [0, dice.between(-0.15, 0.15), 0] });
    kit.box([size * 0.2, size * 1.01, size * 1.02], '#e8c49a', { at });
  };
  crate([0.2, 0.05, 0.7], 0.32);
  crate([0.56, 0.05, 0.74], 0.36);
  crate([0.34, 0.4, 0.72], 0.28);
  crate([1.2, 0, 0.5], 0.38);
  crate([1.24, 0.38, 0.5], 0.3);
};

const bank = (kit: Kit) => {
  kit.box([1.9, 0.6, 1.1], color.steel, { at: [0, -0.4, 0] });
  for (let i = 0; i < 2; i++) kit.box([1.9 - i * 0.14, 0.1, 1.2 - i * 0.14], color.mist, { at: [0, 0.18 + i * 0.1, 0.06] });
  kit.box([1.6, 0.95, 0.85], '#c9cdea', { at: [0, 0.38, 0] });
  for (const x of [-0.66, -0.24, 0.24, 0.66]) {
    kit.drum(0.085, 0.86, color.paper, { at: [x, 0.42, 0.5] });
    kit.box([0.23, 0.07, 0.23], color.paper, { at: [x, 0.36, 0.5] });
    kit.box([0.23, 0.07, 0.23], color.paper, { at: [x, 1.25, 0.5] });
  }
  kit.box([0.3, 0.7, 0.04], color.lamp, { at: [0, 0.38, 0.44], glow: 1 });
  kit.box([1.76, 0.12, 1.1], color.mint, { at: [0, 1.32, 0.03] });
  const gable = new Shape();
  gable.moveTo(-0.9, 0);
  gable.lineTo(0.9, 0);
  gable.lineTo(0, 0.44);
  kit.cut(gable, 1.06, '#4c9f98', { at: [0, 1.44, -0.5] });
  const coin = (at: Spot, turn: Spot, size: number) =>
    kit.within({ at, turn }, () => {
      kit.drum(size, size * 0.24, '#e9a94f', {});
      kit.drum(size * 0.76, size * 0.28, color.yellow, { at: [0, -size * 0.02, 0] });
    });
  coin([0, 2.28, -0.05], [Math.PI / 2, 0.0, 0], 0.46);
  for (let i = 0; i < 5; i++) coin([1.2 + (i % 2) * 0.03, 0.02 + i * 0.075, 0.42], [0, 0, 0], 0.26);
  for (let i = 0; i < 3; i++) coin([-1.24, 0.02 + i * 0.075, 0.38], [0, 0, 0], 0.24);
};

const studio = (kit: Kit, dice: Dice) => {
  house(kit, dice, { width: 1.35, depth: 1, floors: 1, wall: '#e0c2ae', roof: '#c46a62', plain: true });
  kit.box([0.3, 0.52, 0.05], color.plum, { at: [-0.42, 0.06, 0.5] });
  kit.box([0.66, 0.38, 0.05], color.lamp, { at: [0.24, 0.18, 0.5], glow: 1 });
  kit.within({ at: [0, 1.06, 0.1], turn: [-0.06, 0, 0] }, () => {
    for (const x of [-0.55, 0.55]) kit.box([0.06, 0.2, 0.06], color.steel, { at: [x, -0.14, 0] });
    kit.box([1.62, 1.14, 0.1], color.paper);
    kit.box([1.54, 0.86, 0.04], '#263061', { at: [0, 0.05, 0.05], glow: 1 });
    for (const [i, tone] of [color.red, color.yellow, color.mint].entries()) kit.ball(0.05, tone, { at: [-0.68 + i * 0.14, 1.03, 0.06], glow: 1 });
    kit.box([0.86, 0.09, 0.03], color.mist, { at: [0.24, 0.98, 0.05] });
    for (const [x, y, w, h, tone] of [[-0.36, 0.46, 0.66, 0.36, color.pink], [0.38, 0.62, 0.6, 0.07, color.paper], [0.3, 0.48, 0.44, 0.06, color.mist], [-0.5, 0.14, 0.4, 0.22, color.cyan], [0, 0.14, 0.4, 0.22, color.violet], [0.5, 0.14, 0.4, 0.22, color.yellow]] as const)
      kit.box([w, h, 0.02], tone, { at: [x, y, 0.075], glow: 1 });
    kit.within({ at: [0.58, 0.32, 0.1], size: [0.44, 0.44, 1] }, () => kit.cut(icons.cursor(), 0.05, '#ffffff', { glow: 1 }));
  });
};

/** Each career planet has its own building. The order comes from career.yaml. */
export const landmarks: Record<World, (kit: Kit, dice: Dice) => void> = {
  'fullstack-labs': layers,
  'simples-dental': clinic,
  'exon-sistemas': warehouse,
  organizze: bank,
  'drift-web': studio,
};

/** The tram stops are fixed scenery on the home planet. */
export const stops: { icon: Icon; tone: string; building: (kit: Kit, dice: Dice) => void }[] = [
  { icon: 'star', tone: color.violet, building: layers },
  { icon: 'tooth', tone: color.mint, building: clinic },
  { icon: 'fish', tone: color.cyan, building: warehouse },
  { icon: 'heart', tone: color.yellow, building: bank },
  { icon: 'cursor', tone: color.pink, building: studio },
];

export const stop = (kit: Kit, { icon, tone }: (typeof stops)[number]) => platform(kit, icon, tone);

export const launchPad = (kit: Kit) => {
  terrace(kit, 1.55, color.slate, color.stone);
  kit.ring(1.1, 0.03, color.yellow, { at: [0, FLOOR, 0], turn: upright });
  kit.within({ at: [0.2, FLOOR, 0] }, () => {
    for (let i = 0; i < 3; i++) {
      const angle = (i / 3) * TAU + 0.5;
      const fin = new Shape();
      fin.moveTo(0.3, 0.95);
      fin.lineTo(0.72, 0.36);
      fin.lineTo(0.72, 0);
      fin.lineTo(0.3, 0.3);
      kit.cut(fin, 0.08, color.red, { turn: [0, angle, 0] });
    }
    kit.drum(0.2, 0.2, color.steel, { at: [0, 0.16, 0] }, { top: 0.14 });
    kit.lathe([[0.02, 0.34], [0.3, 0.36], [0.4, 0.8], [0.43, 1.3], [0.38, 1.8], [0.3, 2.1]], color.paper, {}, 28);
    kit.lathe([[0.31, 2.08], [0.24, 2.36], [0.12, 2.62], [0.01, 2.76]], color.red, {}, 28);
    kit.ring(0.41, 0.025, color.blue, { at: [0, 0.86, 0], turn: upright });
    kit.drum(0.19, 0.08, color.blue, { at: [0, 1.5, 0.36], turn: upright });
    kit.drum(0.135, 0.12, color.lamp, { at: [0, 1.5, 0.36], turn: upright, glow: 1 });
  });
  kit.within({ at: [-0.92, FLOOR, -0.1] }, () => {
    for (const x of [-0.16, 0.16]) for (const z of [-0.16, 0.16]) kit.box([0.05, 2.3, 0.05], color.orange, { at: [x, 0, z] });
    for (let i = 0; i < 6; i++) {
      kit.box([0.37, 0.04, 0.37], color.orange, { at: [0, 0.32 + i * 0.38, 0] });
      if (i < 5) kit.box([0.03, 0.5, 0.03], color.orange, { at: [0, 0.33 + i * 0.38, 0.16], turn: [0, 0, i % 2 ? 0.75 : -0.75] });
    }
    kit.box([0.62, 0.06, 0.16], color.mist, { at: [0.42, 1.66, 0] });
    kit.ball(0.07, color.red, { at: [0, 2.4, 0], glow: 0.72 });
  });
};

export const pond = (kit: Kit) => {
  kit.drum(1.02, 0.12, color.stone, { at: [0, -0.04, 0], size: [1.2, 1, 0.9] }, { sides: 32 });
  kit.drum(0.92, 0.12, '#3b66b8', { at: [0, -0.03, 0], size: [1.2, 1, 0.9] }, { sides: 32 });
  kit.disc(0.3, '#7fb4ff', { at: [-0.4, 0.094, -0.2], size: [1.4, 1, 0.3], part: 38 });
  kit.disc(0.2, '#7fb4ff', { at: [0.4, 0.094, 0.3], size: [1.5, 1, 0.25], part: 38 });
  for (const [x, z, turn] of [[-0.3, 0.3, 0.5], [0.4, -0.1, 2.4]] as const)
    kit.within({ at: [x, 0.1, z], turn: [-Math.PI / 2, 0, turn], size: [0.36, 0.36, 1] }, () => kit.cut(icons.fish(), 0.012, color.orange));
  for (const [x, z] of [[0.75, 0.42], [-0.85, -0.32], [0.62, 0.6]] as const) {
    kit.disc(0.15, color.leaf, { at: [x, 0.1, z] });
    kit.ball(0.05, color.pink, { at: [x, 0.13, z] });
  }
};
