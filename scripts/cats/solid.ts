/** Smooth solids described by distance functions, and the mesher that turns them into triangles. */

export type Vec3 = readonly [number, number, number];

/** What a coat needs to know about a point on the cat, blended between neighbouring parts. */
export interface Fur {
  /** 0 on the warm trunk, 1 at the cold tips: ears, paws, tail and muzzle. */
  cool: number;
  /** Position along the part, which spaces out the stripes. */
  band: number;
}

export interface Part {
  distance: (point: Vec3) => number;
  fur: (point: Vec3) => Fur;
  /** How softly this part melts into the ones before it. */
  blend: number;
}

const sub = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const clamp = (value: number) => Math.max(0, Math.min(1, value));
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;

type Range = readonly [number, number];
interface Look {
  cool?: Range;
  band?: Range;
  blend?: number;
}

const along = (t: number, { cool = [0, 0], band = [0, 1] }: Look): Fur => ({
  cool: mix(cool[0], cool[1], t),
  band: mix(band[0], band[1], t),
});

/** A capsule whose radius changes from one end to the other. */
export const limb = (from: Vec3, to: Vec3, radii: Range, look: Look = {}): Part => {
  const axis = sub(to, from);
  const at = (point: Vec3) => clamp(dot(sub(point, from), axis) / dot(axis, axis));
  return {
    blend: look.blend ?? 0.12,
    distance: (point) => {
      const t = at(point);
      const offset = sub(point, [from[0] + axis[0] * t, from[1] + axis[1] * t, from[2] + axis[2] * t]);
      return Math.hypot(...offset) - mix(radii[0], radii[1], t);
    },
    fur: (point) => along(at(point), look),
  };
};

export const ball = (center: Vec3, radii: Vec3, look: Look = {}): Part => ({
  blend: look.blend ?? 0.12,
  distance: (point) => {
    const p = sub(point, center);
    const scaled = Math.hypot(p[0] / radii[0], p[1] / radii[1], p[2] / radii[2]);
    const gradient = Math.hypot(p[0] / radii[0] ** 2, p[1] / radii[1] ** 2, p[2] / radii[2] ** 2);
    return gradient === 0 ? -Math.min(...radii) : (scaled * (scaled - 1)) / gradient;
  },
  fur: (point) => along(clamp((point[2] - center[2] + radii[2]) / (2 * radii[2])), look),
});

/** A flattened cone with a round tip. */
export const ear = (base: Vec3, tip: Vec3, radius: number, depth: number, facing: Vec3): Part => {
  const outer = limb(base, tip, [radius, 0.055]);
  const axis = sub(tip, base);
  return {
    blend: 0.07,
    distance: (point) => {
      const stretch = dot(sub(point, base), facing) * (radius / depth - 1);
      const squashed: Vec3 = [
        point[0] + facing[0] * stretch,
        point[1] + facing[1] * stretch,
        point[2] + facing[2] * stretch,
      ];
      return outer.distance(squashed) * (depth / radius);
    },
    fur: (point) => ({ cool: mix(0.78, 1, clamp(dot(sub(point, base), axis) / dot(axis, axis))), band: 0 }),
  };
};

const smoothMin = (a: number, b: number, k: number) => {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - (h * h * k) / 4;
};

const distanceTo = (parts: readonly Part[], point: Vec3) =>
  parts.reduce((nearest, part) => smoothMin(nearest, part.distance(point), part.blend), 1e3);

const furAt = (parts: readonly Part[], point: Vec3): Fur => {
  let total = 0;
  const fur = { cool: 0, band: 0 };
  for (const part of parts) {
    const weight = Math.exp(-Math.max(0, part.distance(point)) * 26);
    const own = part.fur(point);
    total += weight;
    fur.cool += own.cool * weight;
    fur.band += own.band * weight;
  }
  return { cool: fur.cool / total, band: fur.band / total };
};

export interface Mesh {
  positions: number[];
  normals: number[];
  fur: number[];
  indices: number[];
}

/** Surface nets: one vertex for each cell the surface crosses, one quad for each crossed edge. */
export const mesh = (parts: readonly Part[], low: Vec3, high: Vec3, cell: number): Mesh => {
  const size = [0, 1, 2].map((axis) => Math.ceil((high[axis]! - low[axis]!) / cell) + 1) as [number, number, number];
  const [nx, ny, nz] = size;
  const corner = (x: number, y: number, z: number) => x + nx * (y + ny * z);
  const values = new Float32Array(nx * ny * nz);
  for (let z = 0; z < nz; z++)
    for (let y = 0; y < ny; y++)
      for (let x = 0; x < nx; x++)
        values[corner(x, y, z)] = distanceTo(parts, [low[0] + x * cell, low[1] + y * cell, low[2] + z * cell]);

  const result: Mesh = { positions: [], normals: [], fur: [], indices: [] };
  const vertexOf = new Int32Array(values.length).fill(-1);
  const steps = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => [i & 1, (i >> 1) & 1, (i >> 2) & 1] as const);

  for (let z = 0; z < nz - 1; z++)
    for (let y = 0; y < ny - 1; y++)
      for (let x = 0; x < nx - 1; x++) {
        const corners = steps.map(([dx, dy, dz]) => values[corner(x + dx, y + dy, z + dz)]!);
        if (corners.every((value) => value > 0) || corners.every((value) => value <= 0)) continue;
        let count = 0;
        const sum = [0, 0, 0] as [number, number, number];
        for (let a = 0; a < 8; a++)
          for (const bit of [1, 2, 4]) {
            const b = a | bit;
            if (b === a || corners[a]! > 0 === corners[b]! > 0) continue;
            const t = corners[a]! / (corners[a]! - corners[b]!);
            for (let axis = 0; axis < 3; axis++) sum[axis]! += mix(steps[a]![axis]!, steps[b]![axis]!, t);
            count++;
          }
        let point: Vec3 = [
          low[0] + (x + sum[0] / count) * cell,
          low[1] + (y + sum[1] / count) * cell,
          low[2] + (z + sum[2] / count) * cell,
        ];
        const slope = (at: Vec3): Vec3 => {
          const e = cell * 0.4;
          const raw = [0, 1, 2].map((axis) => {
            const [up, down] = [[...at], [...at]] as [number[], number[]];
            up[axis]! += e;
            down[axis]! -= e;
            return distanceTo(parts, up as unknown as Vec3) - distanceTo(parts, down as unknown as Vec3);
          }) as unknown as Vec3;
          const length = Math.hypot(...raw) || 1;
          return [raw[0] / length, raw[1] / length, raw[2] / length];
        };
        let normal = slope(point);
        for (let pass = 0; pass < 3; pass++) {
          const error = distanceTo(parts, point);
          point = [point[0] - normal[0] * error, point[1] - normal[1] * error, point[2] - normal[2] * error];
          normal = slope(point);
        }
        const { cool, band } = furAt(parts, point);
        vertexOf[corner(x, y, z)] = result.positions.length / 3;
        result.positions.push(...point);
        result.normals.push(...normal);
        result.fur.push(cool, band);
      }

  const quad = (a: number, b: number, c: number, d: number, flip: boolean) =>
    result.indices.push(...(flip ? [a, c, b, a, d, c] : [a, b, c, a, c, d]));
  for (let z = 1; z < nz - 1; z++)
    for (let y = 1; y < ny - 1; y++)
      for (let x = 1; x < nx - 1; x++) {
        const inside = values[corner(x, y, z)]! <= 0;
        const v = (dx: number, dy: number, dz: number) => vertexOf[corner(x - dx, y - dy, z - dz)]!;
        if (inside !== values[corner(x + 1, y, z)]! <= 0) quad(v(0, 1, 1), v(0, 0, 1), v(0, 0, 0), v(0, 1, 0), !inside);
        if (inside !== values[corner(x, y + 1, z)]! <= 0) quad(v(1, 0, 1), v(1, 0, 0), v(0, 0, 0), v(0, 0, 1), !inside);
        if (inside !== values[corner(x, y, z + 1)]! <= 0) quad(v(1, 1, 0), v(0, 1, 0), v(0, 0, 0), v(1, 0, 0), !inside);
      }
  return result;
};
