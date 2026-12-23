import { Path, Shape } from 'three';
import type { Spot } from './globe';
import type { Dice } from './dice';
import type { Kit } from './kit';
import { color, neon, roofs, walls } from './palette';

const TAU = Math.PI * 2;

const circle = (x: number, y: number, radius: number) => {
  const shape = new Shape();
  shape.absarc(x, y, radius, 0, TAU, false);
  return shape;
};

const polygon = (points: readonly (readonly [number, number])[]) => {
  const shape = new Shape();
  points.forEach(([x, y], i) => (i ? shape.lineTo(x, y) : shape.moveTo(x, y)));
  return shape;
};

/** Signs use pictures instead of words. Each fits in a unit square around the origin. */
export const icons = {
  cat: () => {
    const shape = new Shape();
    shape.moveTo(-0.42, 0.46);
    shape.lineTo(-0.16, 0.26);
    shape.lineTo(0.16, 0.26);
    shape.lineTo(0.42, 0.46);
    shape.quadraticCurveTo(0.5, -0.1, 0.32, -0.28);
    shape.quadraticCurveTo(0, -0.5, -0.32, -0.28);
    shape.quadraticCurveTo(-0.5, -0.1, -0.42, 0.46);
    for (const x of [-0.18, 0.18]) {
      const eye = new Path();
      eye.absellipse(x, 0, 0.065, 0.1, 0, TAU, true);
      shape.holes.push(eye);
    }
    return [shape];
  },
  fish: () => {
    const shape = new Shape();
    shape.moveTo(0.48, 0);
    shape.quadraticCurveTo(0.16, 0.36, -0.18, 0.06);
    shape.lineTo(-0.48, 0.28);
    shape.lineTo(-0.4, 0);
    shape.lineTo(-0.48, -0.28);
    shape.lineTo(-0.18, -0.06);
    shape.quadraticCurveTo(0.16, -0.36, 0.48, 0);
    const eye = new Path();
    eye.absarc(0.24, 0.06, 0.045, 0, TAU, true);
    shape.holes.push(eye);
    return [shape];
  },
  star: () => [
    polygon(
      Array.from({ length: 10 }, (_, i) => {
        const [reach, angle] = [i % 2 ? 0.21 : 0.48, (i / 10) * TAU + Math.PI / 2];
        return [Math.cos(angle) * reach, Math.sin(angle) * reach] as const;
      }),
    ),
  ],
  moon: () => {
    const shape = new Shape();
    shape.absarc(0, 0, 0.45, 0.9, TAU - 0.35, false);
    shape.absarc(0.2, 0.12, 0.33, TAU - 0.85, 1.35, true);
    return [shape];
  },
  heart: () => {
    const shape = new Shape();
    shape.moveTo(0, -0.42);
    shape.bezierCurveTo(-0.7, 0.02, -0.4, 0.56, 0, 0.2);
    shape.bezierCurveTo(0.4, 0.56, 0.7, 0.02, 0, -0.42);
    return [shape];
  },
  paw: () => {
    const pad = new Shape();
    pad.absellipse(0, -0.16, 0.26, 0.21, 0, TAU, false);
    return [pad, circle(-0.34, 0.08, 0.1), circle(-0.13, 0.28, 0.11), circle(0.13, 0.28, 0.11), circle(0.34, 0.08, 0.1)];
  },
  tooth: () => {
    const shape = new Shape();
    shape.moveTo(-0.38, 0.2);
    shape.bezierCurveTo(-0.36, 0.56, -0.08, 0.46, 0, 0.38);
    shape.bezierCurveTo(0.08, 0.46, 0.36, 0.56, 0.38, 0.2);
    shape.bezierCurveTo(0.38, -0.04, 0.3, -0.46, 0.2, -0.46);
    shape.bezierCurveTo(0.1, -0.46, 0.12, -0.08, 0, -0.08);
    shape.bezierCurveTo(-0.12, -0.08, -0.1, -0.46, -0.2, -0.46);
    shape.bezierCurveTo(-0.3, -0.46, -0.38, -0.04, -0.38, 0.2);
    return [shape];
  },
  cursor: () => [
    polygon([
      [-0.26, 0.46],
      [0.34, -0.06],
      [0.07, -0.09],
      [0.22, -0.4],
      [0.08, -0.46],
      [-0.06, -0.15],
      [-0.26, -0.32],
    ]),
  ],
};

export type Icon = keyof typeof icons;

export const sakura = (kit: Kit, dice: Dice, height = 1.6) => {
  const lean = dice.between(-0.25, 0.25);
  const crown: Spot = [lean * height * 0.5, height * 0.72, 0];
  kit.tube([[0, -0.2, 0], [lean * 0.1, height * 0.3, 0.03], crown], height * 0.055, color.bark);
  kit.tube([[lean * 0.1, height * 0.34, 0], [height * 0.2, height * 0.58, 0.05], [height * 0.36, height * 0.72, 0]], height * 0.032, color.bark);
  kit.tube([[lean * 0.1, height * 0.4, 0], [-height * 0.16, height * 0.6, 0.05], [-height * 0.3, height * 0.74, 0]], height * 0.032, color.bark);
  const tones = [color.blossom, '#ffc4dc', color.rose];
  const lobes = 8;
  for (let i = 0; i < lobes; i++) {
    const angle = (i / lobes) * TAU + dice.between(-0.2, 0.2);
    const reach = height * dice.between(0.2, 0.36);
    kit.puff(height * dice.between(0.17, 0.25), tones[i % 3]!, {
      at: [crown[0] + Math.cos(angle) * reach, crown[1] + height * dice.between(-0.02, 0.18), Math.sin(angle) * reach * 0.85],
      size: [1, 0.82, 1],
      part: 33 + (i % 2) * 0.35,
    });
  }
  kit.puff(height * 0.3, '#ffc4dc', { at: [crown[0], crown[1] + height * 0.24, 0], size: [1, 0.8, 1], part: 33 });
};

export const bush = (kit: Kit, dice: Dice, size = 0.3) => {
  const tone = dice.pick([color.moss, color.leaf, '#3f7f86']);
  for (const x of [-0.7, 0, 0.75])
    kit.puff(size * dice.between(0.75, 1), tone, { at: [x * size, size * (x ? 0.4 : 0.65), dice.between(-0.2, 0.2) * size], part: 34 });
};

export const lamp = (kit: Kit, height = 1.5, glow: string = color.lamp) => {
  kit.drum(0.075, 0.12, color.steel);
  kit.drum(0.028, height, color.steel, {});
  kit.tube([[0, height, 0], [0.04, height + 0.12, 0], [0.2, height + 0.15, 0], [0.3, height + 0.05, 0]], 0.024, color.steel);
  kit.drum(0.13, 0.09, color.slate, { at: [0.3, height - 0.06, 0] }, { top: 0.05 });
  kit.ball(0.075, glow, { at: [0.3, height - 0.08, 0], glow: 1 });
};

export const lantern = (kit: Kit, at: Spot, size = 0.16, glow: string = color.red) => {
  kit.within({ at }, () => {
    kit.ball(size, glow, { glow: 1, size: [1, 1.12, 1] });
    kit.drum(size * 0.5, size * 0.22, color.ink, { at: [0, size * 0.98, 0] });
    kit.drum(size * 0.5, size * 0.22, color.ink, { at: [0, -size * 1.2, 0] });
  });
};

export const sign = (kit: Kit, icon: Icon, glow: string, size: number, back: string = color.night) => {
  kit.drum(size * 0.62, 0.07, back, { turn: [Math.PI / 2, 0, 0], at: [0, 0, -0.07] });
  kit.ring(size * 0.62, size * 0.05, glow, { glow: 1 });
  kit.within({ at: [0, 0, 0.01], size: [size * 0.86, size * 0.86, 1] }, () => kit.cut(icons[icon](), 0.05, glow, { glow: 1 }));
};

const bannerSign = (kit: Kit, dice: Dice, glow: string, height: number) => {
  const count = Math.max(2, Math.floor(height / 0.42));
  kit.box([0.42, count * 0.42 + 0.1, 0.12], color.night);
  kit.box([0.48, 0.05, 0.16], glow, { at: [0, count * 0.42 + 0.1, 0], glow: 1 });
  kit.box([0.48, 0.05, 0.16], glow, { at: [0, -0.05, 0], glow: 1 });
  for (let i = 0; i < count; i++) {
    const icon = dice.pick(['cat', 'fish', 'star', 'moon', 'heart', 'paw'] as const);
    for (const face of [0, Math.PI])
      kit.within({ at: [0, 0.27 + i * 0.42, 0], turn: [0, face, 0], size: [0.31, 0.31, 1] }, () =>
        kit.sticker(icons[icon](), i % 2 ? color.paper : glow, { at: [0, 0, 0.066], glow: dice.chance(0.2) ? dice.between(0.55, 0.9) : 1 }),
      );
  }
};

const waterTank = (kit: Kit) => {
  for (const [x, z] of [[-0.17, -0.17], [0.17, -0.17], [-0.17, 0.17], [0.17, 0.17]] as const)
    kit.box([0.04, 0.26, 0.04], color.steel, { at: [x, 0, z] });
  kit.drum(0.27, 0.4, color.wood, { at: [0, 0.24, 0] });
  for (const y of [0.34, 0.51]) kit.drum(0.285, 0.04, color.bark, { at: [0, y, 0] });
  kit.drum(0.3, 0.17, color.steel, { at: [0, 0.64, 0] }, { top: 0.02 });
};

const airUnit = (kit: Kit, at: Spot, turn = 0) =>
  kit.within({ at, turn: [0, turn, 0] }, () => {
    kit.box([0.32, 0.24, 0.16], color.mist);
    kit.disc(0.08, color.steel, { at: [-0.05, 0.12, 0.085], turn: [Math.PI / 2, 0, 0] }, { sides: 14 });
    kit.box([0.05, 0.16, 0.02], color.stone, { at: [0.1, 0.04, 0.08] });
  });

const antenna = (kit: Kit, at: Spot) =>
  kit.within({ at }, () => {
    kit.drum(0.014, 0.7, color.steel, {});
    for (const [y, w] of [[0.66, 0.24], [0.56, 0.34], [0.46, 0.44]] as const) kit.box([w, 0.018, 0.018], color.steel, { at: [0, y, 0] });
  });

export const awning = (kit: Kit, width: number, tone: string, at: Spot) => {
  const stripes = Math.max(4, Math.round(width / 0.16));
  for (let i = 0; i < stripes; i++)
    kit.box([width / stripes, 0.035, 0.34], i % 2 ? color.paper : tone, {
      at: [at[0] - width / 2 + (width / stripes) * (i + 0.5), at[1], at[2] + 0.13],
      turn: [0.42, 0, 0],
      part: 35 + (i % 2) * 0.3,
    });
};

const pane = (dice: Dice) => {
  if (dice.chance(0.3)) return { tone: '#34406b', glow: 0 };
  return { tone: dice.pick([color.yellow, color.lamp, color.orange, '#ffd9a0', color.cyan]), glow: dice.chance(0.08) ? dice.between(0.55, 0.9) : 1 };
};

export const windowAt = (kit: Kit, dice: Dice, at: Spot, turn: number, [width, height]: readonly [number, number]) =>
  kit.within({ at, turn: [0, turn, 0] }, () => {
    const { tone, glow } = pane(dice);
    kit.panel([width + 0.07, height + 0.07], color.paper, { at: [0, -0.035, 0.012] });
    kit.panel([width, height], tone, { at: [0, 0, 0.018], glow });
    kit.panel([0.03, height], color.paper, { at: [0, 0, 0.024] });
    kit.box([width + 0.1, 0.035, 0.07], color.paper, { at: [0, -0.06, 0.03] });
    if (dice.chance(0.22)) {
      kit.box([width + 0.12, 0.1, 0.14], color.wood, { at: [0, -0.1, 0.06] });
      for (const x of [-0.1, 0, 0.1]) kit.puff(0.065, dice.pick([color.leaf, color.pink, color.moss]), { at: [x, 0.03, 0.09], part: 34 });
    }
  });

export interface House {
  width?: number;
  depth?: number;
  floors?: number;
  wall?: string;
  roof?: string;
  /** Leave the street side empty for a custom front. */
  plain?: boolean;
}

const FLOOR = 0.72;

/** A small city block with a shop below, flats above and clutter on the roof. */
export const house = (kit: Kit, dice: Dice, options: House = {}) => {
  const {
    width = dice.between(1.05, 1.55),
    depth = dice.between(1, 1.35),
    floors = dice.pick([1, 2, 2, 3]),
    wall = dice.pick(walls),
    roof = dice.pick(roofs),
    plain = false,
  } = options;
  const height = floors * FLOOR + 0.16;
  kit.box([width + 0.12, 0.42, depth + 0.12], color.steel, { at: [0, -0.34, 0] });
  kit.box([width, height, depth], wall, { at: [0, 0.06, 0] });

  const faces = [
    { turn: 0, out: depth / 2, span: width },
    { turn: Math.PI / 2, out: width / 2, span: depth },
    { turn: Math.PI, out: depth / 2, span: width },
    { turn: -Math.PI / 2, out: width / 2, span: depth },
  ];
  for (const [side, { turn, out, span }] of faces.entries()) {
    const columns = Math.max(1, Math.floor(span / 0.46));
    for (let floor = 0; floor < floors; floor++) {
      if (side === 0 && floor === 0) continue;
      for (let column = 0; column < columns; column++) {
        const x = ((column + 0.5) / columns - 0.5) * (span - 0.12);
        const at: Spot = [Math.cos(turn) * x + Math.sin(turn) * out, 0.24 + floor * FLOOR, -Math.sin(turn) * x + Math.cos(turn) * out];
        windowAt(kit, dice, at, turn, [0.25, 0.36]);
      }
    }
  }
  for (let floor = 1; floor < floors; floor++)
    kit.box([width + 0.05, 0.05, depth + 0.05], color.paper, { at: [0, 0.04 + floor * FLOOR, 0] });

  if (!plain) {
    const tone = dice.pick(neon);
    kit.box([0.3, 0.52, 0.06], color.plum, { at: [-width * 0.28, 0.06, depth / 2] });
    kit.box([width * 0.46, 0.4, 0.06], color.lamp, { at: [width * 0.16, 0.17, depth / 2], glow: 1 });
    kit.box([0.03, 0.4, 0.09], color.paper, { at: [width * 0.16, 0.17, depth / 2] });
    awning(kit, width * 0.96, tone, [0, 0.68, depth / 2]);
    if (dice.chance(0.55) && floors > 1)
      kit.within({ at: [dice.pick([-1, 1]) * (width / 2 + 0.02), 0.86, depth / 2 + 0.16], turn: [0, dice.between(-0.3, 0.3), 0] }, () =>
        bannerSign(kit, dice, tone, (floors - 1) * FLOOR),
      );
    if (dice.chance(0.4)) airUnit(kit, [width * 0.2, height - 0.42, depth / 2 + 0.08]);
  }

  kit.within({ at: [0, height + 0.06, 0] }, () => {
    if (floors <= 2 && dice.chance(0.45)) {
      const [half, rise] = [depth / 2 + 0.14, 0.52];
      const gable = polygon([[-half, 0], [half, 0], [0, rise]]);
      kit.cut(gable, width + 0.2, roof, { at: [-width / 2 - 0.1, 0, 0], turn: [0, Math.PI / 2, 0] });
      kit.box([0.17, 0.42, 0.17], color.stone, { at: [width * 0.26, 0.14, -0.14] });
      kit.box([0.23, 0.06, 0.23], color.paper, { at: [width * 0.26, 0.56, -0.14] });
      return;
    }
    kit.box([width + 0.1, 0.09, depth + 0.1], roof);
    kit.box([width - 0.12, 0.02, depth - 0.12], color.steel, { at: [0, 0.09, 0] });
    for (const [w, d, x, z] of [
      [width + 0.1, 0.07, 0, depth / 2 + 0.02],
      [width + 0.1, 0.07, 0, -depth / 2 - 0.02],
      [0.07, depth + 0.1, width / 2 + 0.02, 0],
      [0.07, depth + 0.1, -width / 2 - 0.02, 0],
    ] as const)
      kit.box([w, 0.17, d], roof, { at: [x, 0.06, z], part: 36 });
    if (dice.chance(0.6)) kit.within({ at: [-width * 0.2, 0.1, -depth * 0.12] }, () => waterTank(kit));
    else antenna(kit, [-width * 0.24, 0.1, 0]);
    if (dice.chance(0.6)) airUnit(kit, [width * 0.22, 0.1, depth * 0.12], dice.between(-0.4, 0.4));
    if (dice.chance(0.4)) kit.within({ at: [width * 0.24, 0.1, -depth * 0.24] }, () => bush(kit, dice, 0.17));
  });
};

export const book = (kit: Kit, [width, height, depth]: Spot, cover: string, look: { at?: Spot; turn?: number } = {}) =>
  kit.within({ at: look.at ?? [0, 0, 0], turn: [0, look.turn ?? 0, 0] }, () => {
    const board = Math.min(0.06, height * 0.16);
    kit.box([width, board, depth], cover, { part: 37 });
    kit.box([width, board, depth], cover, { at: [0, height - board, 0], part: 37 });
    kit.box([width, height, board * 1.6], cover, { at: [0, 0, depth / 2 - board * 0.8], part: 37 });
    kit.box([width - 0.09, height - board * 2, depth - 0.1], color.cream, { at: [0, board, -0.04] });
    for (let i = 1; i < 4; i++)
      kit.box([width - 0.08, 0.012, depth - 0.09], '#c9b39d', { at: [0, board + ((height - board * 2) * i) / 4, -0.04] });
    for (const x of [-0.34, 0.34]) kit.box([0.07, height * 0.98, 0.02], color.yellow, { at: [x * width, height * 0.01, depth / 2] });
  });

export const mug = (kit: Kit, at: Spot, tone: string) =>
  kit.within({ at }, () => {
    kit.drum(0.075, 0.14, tone, {});
    kit.disc(0.06, color.bark, { at: [0, 0.142, 0] });
    kit.ring(0.045, 0.014, tone, { at: [0.09, 0.07, 0] });
  });

export const plant = (kit: Kit, at: Spot, size = 0.4) =>
  kit.within({ at, size }, () => {
    kit.drum(0.24, 0.42, color.orange, {}, { top: 0.32 });
    kit.ring(0.32, 0.035, color.orange, { at: [0, 0.42, 0], turn: [Math.PI / 2, 0, 0] });
    for (let i = 0; i < 7; i++) {
      const angle = (i / 7) * TAU;
      const reach = i % 2 ? 0.5 : 0.38;
      kit.puff(0.32, i % 2 ? color.leaf : color.moss, {
        at: [Math.cos(angle) * reach * 0.6, 0.74 + (i % 2) * 0.18, Math.sin(angle) * reach * 0.6],
        turn: [Math.sin(angle) * 0.7, 0, -Math.cos(angle) * 0.7],
        size: [0.42, 1.15, 0.24],
      });
    }
  });

/** A string of bulbs that hangs between two points. */
export const bulbs = (kit: Kit, from: Spot, to: Spot, sag: number, count: number) => {
  const at = (t: number): Spot => [
    from[0] + (to[0] - from[0]) * t,
    from[1] + (to[1] - from[1]) * t - sag * 4 * t * (1 - t),
    from[2] + (to[2] - from[2]) * t,
  ];
  kit.tube([0, 0.25, 0.5, 0.75, 1].map(at), 0.012, color.slate, {}, 4);
  for (let i = 1; i < count; i++) {
    const [x, y, z] = at(i / count);
    kit.ball(0.055, neon[i % neon.length]!, { at: [x, y - 0.06, z], glow: 0.55 + (i % 4) * 0.1 }, 8);
  }
};
