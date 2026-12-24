import type { Action } from '../data/models';
import { Roll } from './d20';
import { Alan } from './alan';
import { BufferAttribute, BufferGeometry, Group, Matrix4, Mesh, Quaternion, Vector3, type Camera } from 'three';
import { Cat, type CatOptions, type CatShapes, type Coat } from './cats';
import type { City } from './city';
import { direction, FLOOR, RADIUS, sites, standing, TRACK_LIFT, type Site, type Spot } from './globe';
import { createInkMaterial, light } from './ink';
import type { Solid } from './kit';
import { color, ink } from './palette';

interface Resident extends CatOptions {
  site: Site;
  at: Spot;
  turn: number;
  size: number;
}

const residents: Resident[] = [
  { coat: 'seal', pose: 'sit', site: sites.observatory, at: [0.78, FLOOR, 0.9], turn: -0.16, size: 1.46 },
  { coat: 'calico', pose: 'walk', site: sites.sloparty, at: [-0.05, FLOOR + 0.05, 0.75], turn: -0.62, size: 0.88 },
  { coat: 'lilac', pose: 'loaf', site: sites.dotfiles, at: [0.02, FLOOR + 0.87, -0.72], turn: 0.42, size: 0.56, open: 0, sway: 0.4 },
  { coat: 'lynx', pose: 'sprawl', site: sites.importers, at: [1.05, FLOOR + 0.64, 0.1], turn: -0.42, size: 0.84, open: 0.82, wink: true },
  { coat: 'lynx', pose: 'sprawl', site: sites.picnic, at: [-1.62, FLOOR + 0.035, 0.74], turn: 0.5, size: 0.8, open: 0.82, wink: true },
  { coat: 'seal', pose: 'sit', site: sites.picnic, at: [-0.42, FLOOR + 0.035, 0.42], turn: 0.12, size: 0.94 },
  { coat: 'calico', pose: 'sit', site: sites.picnic, at: [0.62, FLOOR + 0.035, 0.46], turn: -0.12, size: 0.9 },
  { coat: 'lilac', pose: 'loaf', site: sites.picnic, at: [1.5, FLOOR + 0.035, 0.9], turn: -0.42, size: 0.86, open: 0.42 },
];

const lamps: { site: Site; at: Spot; reach: number; tone: string }[] = [
  { site: sites.observatory, at: [-1.9, 1.85, 0.8], reach: 2.6, tone: color.lamp },
  { site: sites.sloparty, at: [-1.1, 2.1, 0.7], reach: 2.7, tone: color.pink },
  { site: sites.sloparty, at: [1.2, 1.7, 0.8], reach: 2.4, tone: color.cyan },
  { site: sites.dotfiles, at: [0.75, 1.75, 0.1], reach: 2.1, tone: color.violet },
  { site: sites.dotfiles, at: [-1, 2.2, 0.7], reach: 1.9, tone: color.orange },
  { site: sites.importers, at: [2.0, 1.8, -0.7], reach: 2.6, tone: color.lamp },
  { site: sites.importers, at: [-1.1, 1.0, 1.4], reach: 1.8, tone: color.cyan },
  { site: sites.picnic, at: [0.2, 1.9, 0.2], reach: 3, tone: color.orange },
];

const toGeometry = ({ position, normal, color, glow, part, index }: Solid) =>
  new BufferGeometry()
    .setAttribute('position', new BufferAttribute(position, 3))
    .setAttribute('normal', new BufferAttribute(normal, 3, true))
    .setAttribute('color', new BufferAttribute(color, 3, true))
    .setAttribute('glow', new BufferAttribute(glow, 1, true))
    .setAttribute('part', new BufferAttribute(part, 1))
    .setIndex(new BufferAttribute(index, 1));

export interface Glance {
  camera: Camera;
  /** The spot at the centre of the screen. */
  focus: Site;
  /** 0 shows the whole planet, 1 is close to the ground. */
  closeness: number;
  /** From 0 to 1, how much the tram follows the camera. */
  follow: number;
  /** In screen units from -1 to 1, or null when nothing points at the page. */
  pointer: { x: number; y: number } | null;
}

const clouds = [
  { shape: 'cloudA', lat: 24, lon: 40, height: 3.4, speed: 1.7, size: 0.9 },
  { shape: 'cloudB', lat: -22, lon: 118, height: 2.7, speed: 2.3, size: 1.06 },
  { shape: 'cloudC', lat: 60, lon: 196, height: 3.6, speed: 1.3, size: 1.2 },
  { shape: 'cloudA', lat: -46, lon: 274, height: 3, speed: 1.9, size: 0.95 },
  { shape: 'cloudB', lat: 6, lon: 340, height: 3.9, speed: 1.5, size: 1.1 },
] as const;

const PAGES = 6;
const ease = (value: number) => {
  const t = Math.min(1, Math.max(0, value));
  return t * t * (3 - 2 * t);
};

export class Planet extends Group {
  readonly cats: Cat[] = [];
  readonly alan: Alan;
  private readonly residentOf = new Map<Cat, { site: Vector3; other: Vector3; size: number }>();
  private readonly material = createInkMaterial();
  private readonly tram: Mesh;
  readonly die: Mesh;
  readonly roll = new Roll();
  private readonly disco: Mesh;
  private readonly balloons: Mesh;
  private readonly satellite: Mesh;
  private readonly clouds: Mesh[];
  private readonly pages: Mesh[];
  private readonly petals: Mesh[];
  private readonly lampSpots = lamps.map(({ site, at }) => new Vector3(...at).applyMatrix4(standing(site)));
  private tramLongitude = 24;
  private partyStart = -10;

  resident(coat: Coat | undefined, picnic: boolean) {
    return this.cats.find((cat, i) => cat.coat === coat && (residents[i]!.site === sites.picnic) === picnic);
  }

  activate(action: Action, time: number) {
    if (action === 'party') this.partyStart = time;
  }

  constructor(city: City, shapes: CatShapes) {
    super();
    const solid = (name: keyof City) => new Mesh(toGeometry(city[name]), this.material);
    this.tram = solid('tram');
    this.die = solid('die');
    this.disco = solid('disco');
    this.balloons = solid('balloons');
    this.satellite = solid('satellite');
    this.clouds = clouds.map(({ shape }) => solid(shape));
    const page = toGeometry(city.page);
    this.pages = Array.from({ length: PAGES }, () => new Mesh(page, this.material));
    const petal = toGeometry(city.petal);
    this.petals = Array.from({ length: 16 }, () => new Mesh(petal, this.material));
    const movers = [this.tram, this.die, this.disco, this.balloons, this.satellite, ...this.clouds, ...this.pages, ...this.petals];
    for (const mesh of movers) mesh.matrixAutoUpdate = false;
    this.add(solid('ground'), ...movers);
    this.alan = new Alan(city);
    this.alan.applyMatrix4(
      standing(sites.observatory)
        .multiply(new Matrix4().makeTranslation(-1.24, FLOOR + 0.03, 1.53))
        .multiply(new Matrix4().makeRotationY(0.43)),
    );
    this.alan.scale.setScalar(1.18);
    this.add(this.alan);
    lamps.forEach(({ tone }, i) => light.uLampColors.value[i]!.copy(ink(tone)));

    for (const resident of residents) {
      const cat = new Cat(shapes, resident);
      const { site, at, turn, size } = resident;
      cat.applyMatrix4(standing(site).multiply(new Matrix4().makeTranslation(...at)).multiply(new Matrix4().makeRotationY(turn)));
      cat.scale.setScalar(size);
      this.add(cat);
      this.cats.push(cat);
      const other = residents.find((r) => r !== resident && r.coat === resident.coat)!;
      this.residentOf.set(cat, { site: direction(site), other: direction(other.site), size });
    }
  }

  private place(mesh: Mesh, site: Site, at: Spot, turn: Spot = [0, 0, 0], size = 1) {
    mesh.visible = size > 0.01;
    mesh.matrix
      .copy(standing(site))
      .multiply(new Matrix4().makeTranslation(...at))
      .multiply(new Matrix4().makeRotationY(turn[1]))
      .multiply(new Matrix4().makeRotationX(turn[0]))
      .multiply(new Matrix4().makeRotationZ(turn[2]))
      .multiply(new Matrix4().makeScale(size, size, size));
  }

  update(time: number, step: number, { camera, focus, closeness, follow, pointer }: Glance) {
    const drift = this.tramLongitude + step * 5;
    const gap = ((((focus.lon - 1 - drift) % 360) + 540) % 360) - 180;
    this.tramLongitude = drift + gap * (1 - (1 - follow) ** (step * 12));
    this.place(this.tram, { lat: 0, lon: this.tramLongitude }, [0, TRACK_LIFT + 0.03 + Math.abs(Math.sin(time * 9)) * 0.008, 0]);

    const party = Math.min(1, Math.max(0, 1 - (time - this.partyStart) / 3.5));
    const t = this.roll.progress(time);
    const bounce = Math.sin(t * Math.PI) * (1 - t * 0.55);
    const dieSpot = new Vector3(1.015, FLOOR + 2.65 + Math.sin(time * 1.1) * 0.085 + bounce * 0.72, -0.62 + bounce * 2.1)
      .applyMatrix4(standing(sites.importers));
    // Face the actual camera, including its off-centre view on narrow screens.
    const world = dieSpot.clone().applyMatrix4(this.matrixWorld);
    const up = new Vector3(0, 1, 0).applyQuaternion(camera.quaternion);
    const facing = new Quaternion().setFromRotationMatrix(new Matrix4().lookAt(camera.position, world, up))
      .premultiply(this.quaternion.clone().invert());
    const size = 1.72 + 0.55 * bounce;
    this.die.matrix.compose(dieSpot, this.roll.rotation(time, facing), new Vector3(size, size, size));
    this.place(
      this.disco,
      sites.sloparty,
      [1.55, 2.75 + Math.sin(time) * 0.03, -0.4],
      [0, time * 0.9 - 24 * party, 0],
      1.1 + party * 0.65,
    );
    this.place(
      this.balloons,
      sites.sloparty,
      [-1.72, FLOOR + Math.abs(Math.sin(party * 16)) * party * 0.7, 1],
      [Math.sin(time * 0.9) * 0.05, 0, Math.sin(time * 0.7) * 0.07],
    );
    this.pages.forEach((page, i) => {
      const t = (time * 0.11 + i / PAGES) % 1;
      const arc = Math.sin(t * Math.PI);
      this.place(
        page,
        sites.importers,
        [-1 - 0.95 * arc, FLOOR + 2.7 - t * 1.75 + arc * 0.35, -0.9 + t * 1.75],
        [0.9 * Math.sin(t * 9 + i), t * 4 + i, 0.5 * Math.cos(t * 7)],
        0.9 * ease(Math.min(t, 1 - t) * 6),
      );
    });

    const center = direction(focus);
    this.alan.update(time, pointer);
    const atPicnic = ease((direction(sites.picnic).dot(center) - 0.45) * 4);
    this.petals.forEach((petal, i) => {
      if (!atPicnic) {
        petal.visible = false;
        return;
      }
      const t = (time * (0.15 + (i % 3) * 0.02) + i * 0.618) % 1;
      const phase = time * 2 + i * 5;
      const branch = i % 2 ? -1.75 : 2.05;
      const x = branch * (1 - 0.48 * t) + Math.cos(i * 4) * 0.75 + 0.28 * Math.sin(phase);
      const y = FLOOR + (1 - t) * (i % 2 ? 3.1 : 2.3);
      const z = -1 + (1.8 + Math.sin(i * 3)) * t + 0.18 * Math.cos(phase);
      const size = atPicnic * ease(Math.min(t, 1 - t) * 7);
      this.place(petal, sites.picnic, [x, y, z], [phase, i + t * 3, Math.sin(phase)], size);
    });
    this.clouds.forEach((mesh, i) => {
      const { lat, lon, height, speed, size } = clouds[i]!;
      const site = { lat, lon: lon + time * speed };
      const inTheWay = closeness * (1 - ease((direction(site).angleTo(center) - 0.75) / 0.35));
      this.place(mesh, site, [0, height, 0], [0, 0, 0], size * (1 - inTheWay));
    });
    this.satellite.visible = closeness < 0.99;
    this.satellite.matrix
      .makeRotationZ(0.5)
      .multiply(new Matrix4().makeRotationY(time * 0.16))
      .multiply(new Matrix4().makeTranslation(0, 0, RADIUS + 4.6))
      .multiply(new Matrix4().makeRotationZ(0.4))
      .multiply(new Matrix4().makeScale(1 - closeness, 1 - closeness, 1 - closeness));
    this.updateMatrixWorld();

    const seen = new Vector3();
    for (const cat of this.cats) {
      const { site, other, size } = this.residentOf.get(cat)!;
      const presence = ease((site.dot(center) - other.dot(center)) * 5);
      cat.visible = presence > 0.01;
      if (!cat.visible) continue;
      cat.scale.setScalar(size * presence);
      cat.head.getWorldPosition(seen).project(camera);
      if (pointer) cat.gaze.set(clampOne((pointer.x - seen.x) * 1.4), clampOne((pointer.y - seen.y) * 1.4));
      else cat.gaze.set(Math.sin(time * 0.37) * 0.5, Math.sin(time * 0.23) * 0.25);
      cat.update(time, 1 - Math.exp(-step * 6));
    }
    this.lampSpots.forEach((spot, i) => {
      seen.copy(spot).applyMatrix4(this.matrixWorld);
      const beat = i === 1 || i === 2 ? party * (2 + Math.sin(time * 10 + i * 3)) : 0;
      light.uLamps.value[i]!.set(seen.x, seen.y, seen.z, lamps[i]!.reach + beat);
    });
  }
}

const clampOne = (value: number) => Math.max(-1, Math.min(1, value));

export { toGeometry };
