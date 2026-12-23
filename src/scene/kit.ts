import {
  BufferAttribute,
  BufferGeometry,
  CatmullRomCurve3,
  CylinderGeometry,
  Euler,
  ExtrudeGeometry,
  IcosahedronGeometry,
  LatheGeometry,
  Matrix3,
  Matrix4,
  Quaternion,
  SphereGeometry,
  TorusGeometry,
  TubeGeometry,
  Vector2,
  Vector3,
  ShapeGeometry,
  type Shape,
} from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import type { Spot } from './globe';
import { ink } from './palette';

export interface Place {
  at?: Spot | undefined;
  /** Euler angles in radians. */
  turn?: Spot | undefined;
  size?: number | Spot | undefined;
}

interface Look extends Place {
  /** 1 glows steadily. A value between 0.5 and 0.95 blinks, and the value sets the rhythm. */
  glow?: number;
  /** Things that share a part have no ink line between them. */
  part?: number;
}

/** Plain arrays, so a worker can hand them over without copying. */
export interface Solid {
  position: Float32Array;
  normal: Int8Array;
  color: Uint8Array;
  glow: Uint8Array;
  part: Uint8Array;
  index: Uint32Array;
}

const PARTS = 31;

const placed = ({ at = [0, 0, 0], turn = [0, 0, 0], size = 1 }: Place) =>
  new Matrix4().compose(
    new Vector3(...at),
    new Quaternion().setFromEuler(new Euler(...turn)),
    typeof size === 'number' ? new Vector3(size, size, size) : new Vector3(...size),
  );

const geometry = (position: number[], normal: number[], index: number[]) =>
  new BufferGeometry()
    .setAttribute('position', new BufferAttribute(new Float32Array(position), 3))
    .setAttribute('normal', new BufferAttribute(new Float32Array(normal), 3))
    .setIndex(index);

const quads = (faces: { corners: Spot[]; normal: Spot }[]) =>
  geometry(
    faces.flatMap(({ corners }) => corners.flat()),
    faces.flatMap(({ normal }) => [normal, normal, normal, normal].flat()),
    faces.flatMap((_, i) => [0, 1, 2, 0, 2, 3].map((corner) => corner + i * 4)),
  );

/** A box without its underside, which nobody sees. */
const openBox = (width: number, y: number, depth: number) => {
  const [x, z] = [width / 2, depth / 2];
  return quads([
    { normal: [0, 0, 1], corners: [[-x, 0, z], [x, 0, z], [x, y, z], [-x, y, z]] },
    { normal: [0, 0, -1], corners: [[x, 0, -z], [-x, 0, -z], [-x, y, -z], [x, y, -z]] },
    { normal: [1, 0, 0], corners: [[x, 0, z], [x, 0, -z], [x, y, -z], [x, y, z]] },
    { normal: [-1, 0, 0], corners: [[-x, 0, -z], [-x, 0, z], [-x, y, z], [-x, y, -z]] },
    { normal: [0, 1, 0], corners: [[-x, y, z], [x, y, z], [x, y, -z], [-x, y, -z]] },
  ]);
};

/** A flat fan in the xz plane that drops at the edge by `bend`, to hug a round ground. */
const fan = (radius: number, sides: number, bend: number) => {
  const [position, index]: [number[], number[]] = [[0, 0, 0], []];
  for (let i = 0; i < sides; i++) {
    const angle = (i / sides) * Math.PI * 2;
    position.push(Math.cos(angle) * radius, -bend, Math.sin(angle) * radius);
    index.push(0, 1 + ((i + 1) % sides), 1 + i);
  }
  return geometry(position, Array.from({ length: position.length }, (_, i) => (i % 3 === 1 ? 1 : 0)), index);
};

const icospheres = new Map<number, BufferGeometry>();

/** Shares its corners, unlike the stock icosahedron, so it has a sixth of the vertices. */
const icosphere = (detail: number) => {
  const known = icospheres.get(detail);
  if (known) return known;
  const made = mergeVertices(new IcosahedronGeometry(1, detail).deleteAttribute('uv').deleteAttribute('normal'));
  made.setAttribute('normal', made.getAttribute('position').clone());
  icospheres.set(detail, made);
  return made;
};

const sidesFor = (radius: number, most: number) => Math.min(most, Math.round(8 + radius * 34));

/** Collects coloured solids into one geometry, so a whole city is one draw call. */
export class Kit {
  private readonly positions: number[] = [];
  private readonly normals: number[] = [];
  private readonly colors: number[] = [];
  private readonly glows: number[] = [];
  private readonly parts: number[] = [];
  private readonly indices: number[] = [];
  private frame = new Matrix4();
  private nextPart = 0;

  /** Runs `build` inside a moved, turned or scaled frame. */
  within(place: Place | Matrix4, build: () => void) {
    const outer = this.frame;
    this.frame = outer.clone().multiply(place instanceof Matrix4 ? place : placed(place));
    build();
    this.frame = outer;
  }

  add(shape: BufferGeometry, color: string, { glow = 0, part, ...place }: Look = {}) {
    const matrix = this.frame.clone().multiply(placed(place));
    const turn = new Matrix3().getNormalMatrix(matrix);
    const position = shape.getAttribute('position');
    const normal = shape.getAttribute('normal');
    const start = this.positions.length / 3;
    const { r, g, b } = ink(color);
    const id = part ?? 1 + ((this.nextPart++ * 12) % PARTS);
    const point = new Vector3();
    for (let i = 0; i < position.count; i++) {
      point.fromBufferAttribute(position, i).applyMatrix4(matrix);
      this.positions.push(point.x, point.y, point.z);
      point.fromBufferAttribute(normal, i).applyMatrix3(turn).normalize();
      this.normals.push(point.x * 127, point.y * 127, point.z * 127);
      this.colors.push(r * 255, g * 255, b * 255);
      this.glows.push(glow * 255);
      this.parts.push(id * 4);
    }
    const { index } = shape;
    for (let i = 0; i < (index?.count ?? position.count); i++) this.indices.push(start + (index ? index.getX(i) : i));
  }

  /** Boxes, drums and cones stand on their base. */
  box([width, height, depth]: Spot, color: string, look?: Look) {
    this.add(openBox(width, height, depth), color, look);
  }

  /** A flat rectangle that faces z and stands on its base. */
  panel([width, height]: readonly [number, number], color: string, look?: Look) {
    const x = width / 2;
    this.add(quads([{ normal: [0, 0, 1], corners: [[-x, 0, 0], [x, 0, 0], [x, height, 0], [-x, height, 0]] }]), color, look);
  }

  triangle(corners: readonly [Spot, Spot, Spot], color: string, look?: Look) {
    const [a, b, c] = corners.map((corner) => new Vector3(...corner)) as [Vector3, Vector3, Vector3];
    const normal = b.clone().sub(a).cross(c.clone().sub(a)).normalize().toArray();
    this.add(geometry(corners.flat(), [...normal, ...normal, ...normal], [0, 1, 2]), color, look);
  }

  drum(radius: number, height: number, color: string, look?: Look, { top = radius, sides = sidesFor(Math.max(radius, top), 32) } = {}) {
    this.add(new CylinderGeometry(top, radius, height, sides, 1, true).translate(0, height / 2, 0), color, look);
    if (top <= 0.02) return;
    const { at = [0, 0, 0], turn = [0, 0, 0], size = 1, ...rest } = look ?? {};
    const part = rest.part ?? 1 + (((this.nextPart - 1) * 12) % PARTS);
    this.within({ at, turn, size }, () => this.add(fan(top, sides, 0), color, { ...rest, part, at: [0, height, 0] }));
  }

  ball(radius: number, color: string, look?: Look, sides = sidesFor(radius, 26)) {
    this.add(new SphereGeometry(radius, sides, Math.ceil(sides * 0.6)), color, look);
  }

  dome(radius: number, color: string, look?: Look, sides = 32) {
    this.add(new SphereGeometry(radius, sides, sides / 3, 0, Math.PI * 2, 0, Math.PI / 2), color, look);
  }

  /** A smooth ball with even triangles, for clouds and treetops. */
  puff(radius: number, color: string, look?: Look) {
    const detail = radius > 0.4 ? 3 : radius > 0.12 ? 2 : 1;
    this.within({ at: look?.at, turn: look?.turn, size: look?.size }, () => {
      this.add(icosphere(detail), color, { ...look, at: [0, 0, 0], turn: [0, 0, 0], size: radius });
    });
  }

  ring(radius: number, thickness: number, color: string, look?: Look, arc = Math.PI * 2) {
    this.add(new TorusGeometry(radius, thickness, 5, Math.round((sidesFor(radius, 40) * arc) / (Math.PI * 2)), arc), color, look);
  }

  disc(radius: number, color: string, look?: Look, { sides = 20, bend = 0 } = {}) {
    this.add(fan(radius, sides, bend), color, look);
  }

  tube(points: readonly Spot[], thickness: number, color: string, look?: Look, sides = 6) {
    const curve = new CatmullRomCurve3(points.map((point) => new Vector3(...point)));
    this.add(new TubeGeometry(curve, points.length * 3, thickness, sides), color, look);
  }

  /** Spins a profile of [radius, height] pairs around the y axis. */
  lathe(profile: readonly (readonly [number, number])[], color: string, look?: Look, sides = 28) {
    this.add(new LatheGeometry(profile.map(([x, y]) => new Vector2(x, y)), sides), color, look);
  }

  cut(shape: Shape | Shape[], depth: number, color: string, look?: Look) {
    this.add(new ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 6 }), color, look);
  }

  /** A cut-out with no thickness. */
  sticker(shape: Shape | Shape[], color: string, look?: Look) {
    this.add(new ShapeGeometry(shape, 5), color, look);
  }

  build(): Solid {
    return {
      position: new Float32Array(this.positions),
      normal: new Int8Array(this.normals),
      color: new Uint8Array(this.colors),
      glow: new Uint8Array(this.glows),
      part: new Uint8Array(this.parts),
      index: new Uint32Array(this.indices),
    };
  }
}
