import {
  BufferAttribute,
  BufferGeometry,
  CatmullRomCurve3,
  DoubleSide,
  GLSL3,
  Group,
  Mesh,
  ShaderMaterial,
  SphereGeometry,
  Vector2,
  Vector3,
} from 'three';
import layout from './cats.json';
import { light, lighting, outputs } from './ink';
import { ink } from './palette';

export type Pose = 'sit' | 'loaf' | 'walk' | 'sprawl';
type Section = Pose | 'head';

/** Coats copied from photos of Alan's four cats. */
const coats = {
  seal: { warm: '#c9ad97', back: '#a98a78', middle: '#86655c', cold: '#43303a', stripe: '#43303a', ear: '#7c5464', nose: '#2c1f28', iris: '#7cc4ff', pattern: 0 },
  lilac: { warm: '#f1e1cb', back: '#d2bba4', middle: '#b7a3a9', cold: '#83758d', stripe: '#83758d', ear: '#b58ea2', nose: '#5f5169', iris: '#8fb6ff', pattern: 0 },
  lynx: { warm: '#efe6da', back: '#cdbfb2', middle: '#ddd2c6', cold: '#f4ede4', stripe: '#74666f', ear: '#b98d9b', nose: '#c57e80', iris: '#a5dcf2', pattern: 1 },
  calico: { warm: '#fbf6ef', back: '#fbf6ef', middle: '#fbf6ef', cold: '#fbf6ef', stripe: '#574741', ear: '#f0b4ae', nose: '#f08d95', iris: '#b7c47c', pattern: 2 },
} as const;

export type Coat = keyof typeof coats;

/** Where the head sits and how the tail lies in each pose. */
const rigs: Record<Pose, { head: [number, number, number]; tail: [number, number, number][] }> = {
  sit: { head: [0, 1.56, 0.24], tail: [[0, 0.22, -0.56], [0.34, 0.13, -0.72], [0.72, 0.11, -0.5], [0.86, 0.11, -0.06], [0.74, 0.12, 0.34], [0.52, 0.14, 0.58]] },
  loaf: { head: [0, 0.92, 0.6], tail: [[0.1, 0.24, -0.92], [0.46, 0.13, -0.94], [0.74, 0.11, -0.56], [0.76, 0.11, -0.06], [0.64, 0.12, 0.36], [0.44, 0.13, 0.62]] },
  walk: { head: [0, 1.38, 0.76], tail: [[0, 0.9, -0.76], [0, 1.02, -1.02], [0.02, 1.3, -1.16], [0.05, 1.62, -1.1], [0.1, 1.88, -0.94], [0.1, 1.98, -0.72]] },
  sprawl: { head: [0, 0.78, 0.68], tail: [[0, 0.3, -0.98], [0.2, 0.16, -1.24], [0.52, 0.11, -1.36], [0.86, 0.11, -1.2], [1.08, 0.12, -0.9], [1.14, 0.14, -0.6]] },
};

const furShader = /* glsl */ `
uniform vec3 uWarm;
uniform vec3 uBack;
uniform vec3 uMiddle;
uniform vec3 uCold;
uniform vec3 uStripe;
uniform vec3 uEar;
uniform int uPattern;
uniform float uSection;
uniform vec2 uShut;

float hash(vec3 p) {
  p = fract(p * vec3(0.1031, 0.1030, 0.0973));
  p += dot(p, p.yxz + 33.33);
  return fract((p.x + p.y) * p.z);
}

float noise(vec3 p) {
  vec3 i = floor(p);
  vec3 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(mix(hash(i), hash(i + vec3(1, 0, 0)), f.x), mix(hash(i + vec3(0, 1, 0)), hash(i + vec3(1, 1, 0)), f.x), f.y),
    mix(mix(hash(i + vec3(0, 0, 1)), hash(i + vec3(1, 0, 1)), f.x), mix(hash(i + vec3(0, 1, 1)), hash(i + vec3(1, 1, 1)), f.x), f.y),
    f.z);
}

/** uSection: 0 body, 1 head, 2 tail. */
vec3 coat(vec3 p, vec3 normal, float cool, float band) {
  float ragged = (noise(p * 7.0) - 0.5) * 0.07;
  float back = edge(normal.y * 0.7 - normal.z * 0.5 + ragged * 2.0, 0.42);
  bool onHead = uSection == 1.0;
  bool onTail = uSection == 2.0;

  if (uPattern == 0) {
    vec3 color = onHead ? uWarm : mix(uWarm, uBack, back);
    float cold = onHead ? cool + ragged : cool + ragged * 1.4;
    color = mix(color, uMiddle, edge(cold, onHead ? 0.3 : 0.5));
    return mix(color, uCold, edge(cold, onHead ? 0.46 : 0.68));
  }

  if (uPattern == 1) {
    vec3 color = mix(uWarm, uBack, onHead ? edge(p.y + ragged * 2.0, -0.06) : back);
    float stripe;
    if (onHead) {
      float crown = step(0.12, p.y) * edge(p.y, 0.14) * edge(sin(p.x * 27.0 + 1.57), 0.35) * step(abs(p.x), 0.3);
      float cheek = edge(sin(p.y * 38.0 + abs(p.x) * 9.0), 0.45) * edge(abs(p.x), 0.36) * step(p.y, 0.1);
      stripe = max(crown, cheek);
      color = mix(color, uWarm, edge(cool, 0.52));
      color = mix(color, uStripe * 1.25, edge(cool, 0.8) * step(0.2, p.y));
    } else {
      float wave = sin(band * (onTail ? 44.0 : 8.0) + noise(p * 4.0) * 2.4);
      stripe = edge(wave, onTail ? 0.0 : 0.3) * (onTail ? 1.0 : edge(normal.y + abs(normal.x) * 0.6 + (noise(p * 6.0 + 3.0) - 0.5) * 1.3, 0.34));
      if (onTail) stripe = max(stripe, edge(cool, 0.88));
      stripe *= 1.0 - (onTail ? 0.0 : edge(cool, 0.8));
    }
    return mix(color, uStripe, stripe * (onTail ? 1.0 : 0.72));
  }

  vec3 orange = vec3(0.925, 0.592, 0.31);
  vec3 dark = uStripe;
  float tabby = edge(sin((onHead ? p.x * 46.0 : band * 11.0) + noise(p * 6.0) * 2.0), 0.55);
  dark = mix(dark, dark * 0.66, tabby);
  if (onTail) return mix(orange, dark, edge(sin(band * 17.0 + 0.8), 0.1));
  if (onHead) {
    float blaze = abs(p.x + 0.02 + ragged * 0.4) - mix(0.24, 0.0, smoothstep(-0.2, 0.36, p.y));
    float patchy = edge(blaze, 0.0) * edge(p.y + ragged, -0.13);
    return mix(uWarm, p.x < 0.0 ? dark : orange, patchy);
  }
  float where = noise(p * 1.7 + vec3(4.1, 1.7, 2.3)) + ragged + normal.y * 0.13 - cool * 0.5;
  vec3 color = mix(uWarm, orange, edge(where, 0.5));
  float darker = noise(p * 1.9 + vec3(9.2, 3.1, 7.7)) + ragged + normal.y * 0.16 - cool * 0.6;
  return mix(color, dark, edge(darker, 0.56));
}
`;

const createFurMaterial = (coat: Coat, section: 0 | 1 | 2) => {
  const colors = coats[coat];
  return new ShaderMaterial({
    glslVersion: GLSL3,
    uniforms: {
      ...light,
      uWarm: { value: ink(colors.warm) },
      uBack: { value: ink(colors.back) },
      uMiddle: { value: ink(colors.middle) },
      uCold: { value: ink(colors.cold) },
      uStripe: { value: ink(colors.stripe) },
      uEar: { value: ink(colors.ear) },
      uPattern: { value: colors.pattern },
      uSection: { value: section },
      uShut: { value: new Vector2() },
    },
    vertexShader: /* glsl */ `
      in vec2 fur;
      out vec3 vWorld;
      out vec3 vNormal;
      out vec3 vLocal;
      out vec3 vLocalNormal;
      out vec2 vFur;
      out float vDepth;
      void main() {
        vec4 world = modelMatrix * vec4(position, 1.0);
        vec4 view = viewMatrix * world;
        vWorld = world.xyz;
        vNormal = normalize(mat3(modelMatrix) * normal);
        vLocal = position;
        vLocalNormal = normal;
        vFur = fur;
        vDepth = -view.z;
        gl_Position = projectionMatrix * view;
      }
    `,
    fragmentShader: /* glsl */ `
      precision highp float;
      ${outputs}
      in vec3 vWorld;
      in vec3 vNormal;
      in vec3 vLocal;
      in vec3 vLocalNormal;
      in vec2 vFur;
      in float vDepth;
      ${lighting}
      ${furShader}
      void main() {
        vec3 normal = normalize(vNormal);
        vec3 base = coat(vLocal, normalize(vLocalNormal), vFur.x, vFur.y);
        float id = ${section}.0;
        if (uSection == 1.0) {
          float side = abs(vLocal.x);
          float up = (vLocal.y - 0.3) / 0.34;
          float across = abs(side - 0.3 - up * 0.115);
          float inner = edge(0.1 * (1.0 - up) * smoothstep(-0.05, 0.3, up) - across, 0.0) * step(0.0, up) * step(0.15, vLocalNormal.z);
          base = mix(base, uEar, inner);
          vec2 m = vLocal.xy - vec2(0.0, -0.17);
          float smile = abs(length(vec2(abs(m.x) - 0.062, m.y + 0.0)) - 0.062);
          float mouth = (1.0 - edge(smile, 0.0085)) * step(m.y, 0.006) * step(0.3, vLocal.z);
          float split = (1.0 - edge(abs(m.x), 0.007)) * step(m.y, 0.05) * step(-0.004, m.y) * step(0.3, vLocal.z);
          vec2 lid = vec2(side - 0.222, vLocal.y - 0.13);
          float lash = (1.0 - edge(abs(length(lid) - 0.125), 0.014)) * step(lid.y, -0.045) * step(0.1, vLocal.z);
          lash *= vLocal.x < 0.0 ? uShut.x : uShut.y;
          base = mix(base, vec3(0.08, 0.075, 0.12), max(lash, max(mouth, split)));
        }
        vec3 toEye = normalize(cameraPosition - vWorld);
        outColor = vec4(paint(base, mix(uShade, vec3(1.0), 0.3), 0.3, vWorld, normal, toEye), 1.0);
        outShape = vec4(normal.xy, 40.0 + id * 2.0, vDepth);
      }
    `,
  });
};

const createEyeMaterial = (coat: Coat, side: 1 | -1) =>
  new ShaderMaterial({
    glslVersion: GLSL3,
    uniforms: {
      ...light,
      uIris: { value: ink(coats[coat].iris) },
      uLid: { value: ink(coats[coat].pattern === 0 ? coats[coat].cold : coat === 'calico' ? (side < 0 ? '#574741' : '#ec974f') : coats[coat].back) },
      uLook: { value: new Vector2() },
      uOpen: { value: 1 },
      uSide: { value: side },
    },
    vertexShader: /* glsl */ `
      out vec2 vEye;
      out vec3 vWorld;
      out vec3 vNormal;
      out float vDepth;
      void main() {
        vec4 world = modelMatrix * vec4(position, 1.0);
        vec4 view = viewMatrix * world;
        vEye = position.xy;
        vWorld = world.xyz;
        vNormal = normalize(mat3(modelMatrix) * normal);
        vDepth = -view.z;
        gl_Position = projectionMatrix * view;
      }
    `,
    fragmentShader: /* glsl */ `
      precision highp float;
      ${outputs}
      in vec2 vEye;
      in vec3 vWorld;
      in vec3 vNormal;
      in float vDepth;
      uniform vec3 uIris;
      uniform vec3 uLid;
      uniform vec2 uLook;
      uniform float uOpen;
      uniform float uSide;
      ${lighting}
      void main() {
        vec2 p = vEye;
        vec3 ink = vec3(0.075, 0.07, 0.115);
        vec3 normal = normalize(vNormal);
        vec3 toEye = normalize(cameraPosition - vWorld);
        float top = mix(-0.42, 1.02, uOpen) - 0.34 * p.x * p.x - 0.1 * p.x * uSide;
        vec3 eye = mix(uIris * 0.62, uIris, edge(0.42 - p.y + p.x * p.x * 0.25, 0.0));
        eye = mix(eye, uIris * 1.12 + 0.1, edge(-0.38 - p.y + p.x * p.x * 0.3, 0.0));
        vec2 q = (p - uLook * vec2(0.26, 0.2) + vec2(uSide * 0.07, 0.04)) / vec2(0.44, 0.64);
        eye = mix(eye, ink, 1.0 - edge(length(q), 1.0));
        eye = mix(eye, vec3(1.0), 1.0 - edge(length((p - vec2(-0.26, 0.36)) / vec2(0.2, 0.23)), 1.0));
        eye = mix(eye, vec3(1.0), 1.0 - edge(length((p - vec2(0.24, -0.36)) / vec2(0.1, 0.11)), 1.0));
        vec3 lid = paint(uLid, mix(uShade, vec3(1.0), 0.3), 0.3, vWorld, normal, toEye);
        float shut = edge(p.y - top, 0.0);
        float crease = 1.0 - edge(abs(p.y - top + 0.05), 0.11);
        eye = mix(eye, ink, edge(length(p), 0.9));
        vec3 color = mix(eye, lid, shut);
        color = mix(color, ink, crease);
        outColor = vec4(color, 1.0);
        outShape = vec4(normal.xy, 46.0, vDepth);
      }
    `,
  });

const createPlainMaterial = (color: string, id: number) =>
  new ShaderMaterial({
    glslVersion: GLSL3,
    side: DoubleSide,
    uniforms: { ...light, uFlat: { value: ink(color) } },
    vertexShader: /* glsl */ `
      out vec3 vWorld;
      out vec3 vNormal;
      out float vDepth;
      void main() {
        vec4 world = modelMatrix * vec4(position, 1.0);
        vec4 view = viewMatrix * world;
        vWorld = world.xyz;
        vNormal = normalize(mat3(modelMatrix) * normal);
        vDepth = -view.z;
        gl_Position = projectionMatrix * view;
      }
    `,
    fragmentShader: /* glsl */ `
      precision highp float;
      ${outputs}
      in vec3 vWorld;
      in vec3 vNormal;
      in float vDepth;
      uniform vec3 uFlat;
      ${lighting}
      void main() {
        vec3 normal = normalize(vNormal);
        outColor = vec4(paint(uFlat, vec3(0.85), 0.3, vWorld, normal, normalize(cameraPosition - vWorld)), 1.0);
        outShape = vec4(normal.xy, ${id}.0, vDepth);
      }
    `,
  });

export type CatShapes = Record<Section, BufferGeometry>;

/** Unpacks the file that `scripts/build-cats.ts` writes. */
export const unpackCats = (file: ArrayBuffer): CatShapes => {
  let offset = 0;
  const take = <T extends ArrayBufferView>(make: new (file: ArrayBuffer, offset: number, length: number) => T, count: number) => {
    const view = new make(file, offset, count);
    offset += Math.ceil(view.byteLength / 4) * 4;
    return view;
  };
  const shapes = Object.entries(layout.sections).map(([name, { vertices, indices }]) => {
    const place = Float32Array.from(take(Int16Array, vertices * 3), (value) => (value / 32767) * layout.range);
    const facing = Float32Array.from(take(Int8Array, vertices * 3), (value) => value / 127);
    const fur = Float32Array.from(take(Uint8Array, vertices * 2), (value, i) => (i % 2 ? value / 32 : value / 255));
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new BufferAttribute(place, 3));
    geometry.setAttribute('normal', new BufferAttribute(facing, 3));
    geometry.setAttribute('fur', new BufferAttribute(fur, 2));
    geometry.setIndex(new BufferAttribute(take(Uint16Array, indices), 1));
    return [name, geometry];
  });
  return Object.fromEntries(shapes) as CatShapes;
};

const TAIL_RINGS = 40;
const TAIL_SIDES = 10;

/** A tube that is reshaped every frame, so the tail can sway. */
class Tail {
  readonly mesh: Mesh;
  private readonly points: Vector3[];
  private readonly rest: Vector3[];
  private readonly curve: CatmullRomCurve3;
  private readonly geometry = new BufferGeometry();

  constructor(coat: Coat, points: readonly [number, number, number][]) {
    this.rest = points.map((point) => new Vector3(...point));
    this.points = this.rest.map((point) => point.clone());
    this.curve = new CatmullRomCurve3(this.points);
    const count = (TAIL_RINGS + 1) * TAIL_SIDES;
    this.geometry.setAttribute('position', new BufferAttribute(new Float32Array(count * 3), 3));
    this.geometry.setAttribute('normal', new BufferAttribute(new Float32Array(count * 3), 3));
    const fur = new Float32Array(count * 2);
    const indices: number[] = [];
    for (let ring = 0; ring <= TAIL_RINGS; ring++)
      for (let side = 0; side < TAIL_SIDES; side++) {
        const at = ring * TAIL_SIDES + side;
        const t = ring / TAIL_RINGS;
        fur.set([0.5 + t * 0.5, t], at * 2);
        if (ring === TAIL_RINGS) continue;
        const next = ring * TAIL_SIDES + ((side + 1) % TAIL_SIDES);
        indices.push(at, at + TAIL_SIDES, next, next, at + TAIL_SIDES, next + TAIL_SIDES);
      }
    this.geometry.setAttribute('fur', new BufferAttribute(fur, 2));
    this.geometry.setIndex(indices);
    this.mesh = new Mesh(this.geometry, createFurMaterial(coat, 2));
    this.mesh.frustumCulled = false;
    this.sway(0, 0);
  }

  sway(time: number, amount: number) {
    this.points.forEach((point, i) => {
      const reach = (i / (this.points.length - 1)) ** 2 * amount;
      point.copy(this.rest[i]!);
      point.x += Math.sin(time * 1.5 - i * 0.55) * 0.13 * reach;
      point.y += Math.max(0, Math.sin(time * 0.85 - i * 0.4)) * 0.22 * reach;
      point.z += Math.cos(time * 1.15 - i * 0.5) * 0.09 * reach;
    });
    const position = this.geometry.getAttribute('position') as BufferAttribute;
    const normal = this.geometry.getAttribute('normal') as BufferAttribute;
    const center = new Vector3();
    const ahead = new Vector3();
    const across = new Vector3();
    const up = new Vector3();
    const out = new Vector3();
    for (let ring = 0; ring <= TAIL_RINGS; ring++) {
      const t = ring / TAIL_RINGS;
      this.curve.getPoint(t, center);
      this.curve.getTangent(t, ahead);
      across.crossVectors(ahead, up.set(0.12, 0.3, 1)).normalize();
      up.crossVectors(across, ahead).normalize();
      const radius = 0.098 * (1 - 0.18 * t) * Math.sqrt(Math.max(0, 1 - Math.max(0, (t - 0.93) / 0.07) ** 2));
      for (let side = 0; side < TAIL_SIDES; side++) {
        const angle = (side / TAIL_SIDES) * Math.PI * 2;
        out.copy(across).multiplyScalar(Math.cos(angle)).addScaledVector(up, Math.sin(angle));
        const at = ring * TAIL_SIDES + side;
        position.setXYZ(at, center.x + out.x * radius, center.y + out.y * radius, center.z + out.z * radius);
        out.addScaledVector(ahead, Math.max(0, (t - 0.93) / 0.07) ** 2 * 3).normalize();
        normal.setXYZ(at, out.x, out.y, out.z);
      }
    }
    position.needsUpdate = true;
    normal.needsUpdate = true;
  }
}

const whiskerShape = () => {
  const positions: number[] = [];
  for (const side of [-1, 1])
    for (const [lift, drop] of [[0.02, 0.07], [-0.03, 0.0], [-0.08, -0.08]] as const) {
      const [x0, y0, z0] = [side * 0.15, -0.13 + lift, 0.45];
      const [x1, y1, z1] = [side * 0.62, -0.13 + lift + drop, 0.32];
      positions.push(x0, y0 + 0.007, z0, x0, y0 - 0.007, z0, x1, y1, z1);
    }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(positions), 3));
  geometry.computeVertexNormals();
  return geometry;
};

export interface CatOptions {
  coat: Coat;
  pose: Pose;
  /** 0 shut, 1 wide open. */
  open?: number;
  sway?: number;
  /** Keep one eye shut, as in the photo of the tabby. */
  wink?: boolean;
}

export class Cat extends Group {
  readonly head = new Group();
  readonly gaze = new Vector2();
  private readonly tail: Tail;
  private readonly eyes: Mesh<SphereGeometry, ShaderMaterial>[] = [];
  private readonly face: ShaderMaterial;
  private readonly look = new Vector2();
  private readonly phase: number;
  private readonly body: Mesh;
  private happyUntil = 0;
  private now = 0;

  constructor(
    shapes: CatShapes,
    private readonly options: CatOptions,
  ) {
    super();
    const { coat, pose } = options;
    this.phase = { seal: 0, lilac: 1.7, lynx: 3.1, calico: 4.6 }[coat];
    this.body = new Mesh(shapes[pose], createFurMaterial(coat, 0));
    this.tail = new Tail(coat, rigs[pose].tail);
    this.head.position.set(...rigs[pose].head);
    this.face = createFurMaterial(coat, 1);
    this.head.add(new Mesh(shapes.head, this.face));
    const eyeShape = new SphereGeometry(1, 28, 20);
    for (const side of [-1, 1] as const) {
      const eye = new Mesh(eyeShape, createEyeMaterial(coat, side));
      eye.position.set(side * 0.222, 0.045, 0.372);
      eye.rotation.set(-0.1, side * 0.46, side * 0.12);
      eye.scale.set(0.152, 0.158, 0.062);
      this.eyes.push(eye);
      this.head.add(eye);
    }
    const nose = new Mesh(new SphereGeometry(1, 16, 12), createPlainMaterial(coats[coat].nose, 48));
    nose.position.set(0, -0.09, 0.478);
    nose.scale.set(0.05, 0.034, 0.03);
    this.head.add(nose, new Mesh(whiskerShape(), createPlainMaterial('#f4f1ff', 900)));
    this.add(this.body, this.tail.mesh, this.head);
    this.update(0);
  }

  get coat() {
    return this.options.coat;
  }

  /** Shuts its eyes and leans into the hand for a moment. */
  pet() {
    this.happyUntil = this.now + 1.8;
  }

  /** `gaze` runs from -1 to 1 on both axes, as seen by the viewer. */
  update(time: number, calm = 1) {
    const { open = 1, sway = 1, wink = false } = this.options;
    this.now = time;
    const now = time + this.phase;
    const happy = Math.min(1, Math.max(0, this.happyUntil - time) * 3);
    this.look.lerp(this.gaze, calm);
    const blinking = happy > 0 || now % 5.3 > 5.14;
    const shut = [blinking || open === 0, blinking || open === 0 || wink] as const;
    this.eyes.forEach((eye, i) => {
      eye.visible = !shut[i];
      eye.material.uniforms.uOpen!.value = open;
      eye.material.uniforms.uLook!.value.copy(this.look);
    });
    this.face.uniforms.uShut!.value.set(Number(shut[0]), Number(shut[1]));
    this.head.rotation.set(-this.look.y * 0.22 * open, this.look.x * 0.38 * open, Math.sin(now * 0.6) * 0.03 - this.look.x * 0.05 + happy * (0.2 + Math.sin(time * 9) * 0.05));
    const breath = Math.sin(now * 1.9) * 0.012;
    this.body.scale.set(1 + breath, 1 + breath * 0.6, 1 + breath);
    this.tail.sway(now, sway * (1 + happy));
  }
}
