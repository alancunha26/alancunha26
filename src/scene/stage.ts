import type { World, Action } from '../data/models';
import type { Solid } from './kit';
import { PerspectiveCamera, Raycaster, Scene, Vector2, Vector3, WebGLRenderer } from 'three';
import { unpackCats, type Cat, type Coat } from './cats';
import catsFile from './cats.bin?url';
import type { City } from './city';
import CityWorker from './city.worker?worker';
import { DEGREE, RADIUS, type Site } from './globe';
import { light, Outline, Shadow } from './ink';
import { color } from './palette';
import { Planet, toGeometry } from './planet';
import { Orbit } from './flight';
import type { Flight } from './flight-path';
import { Sky } from './sky';
import { Resolution } from './resolution';

/** One camera position. The planet turns so that `site` faces the viewer. */
export interface Shot extends Site {
  /** Degrees between straight up and the way the site points. 0 is on the horizon, 90 faces the viewer. */
  tilt: number;
  /** Camera roll in degrees. */
  bank: number;
  /** Where the text sits, from 0 on the left to 1 on the right. */
  side?: number;
  opening?: number;
  /** Downward shift as a fraction of screen height while the next section scrolls in. */
  drop?: number;
  /** How many world units must fit in the clear part of the screen, in both directions. */
  frame: number;
  /** Height of the target above the ground. */
  lift: number;
  /** 0 for the whole planet, 1 for a spot on the ground. */
  closeness: number;
  /** From 0 to 1, how much the tram follows the camera. */
  follow: number;
}

/** The part of the screen that no text covers, in fractions from the top left. */
export interface Clearing {
  left: number;
  top: number;
  width: number;
  height: number;
  /** Where the scene fades in from the left, as two fractions of the width. */
  veil: readonly [number, number];
}

const FIELD = 24;

type Scenery = { city: City; worlds: Solid[] };
const loadCity = (specs: World[]) =>
  new Promise<Scenery>((resolve, reject) => {
    const worker = new CityWorker();
    worker.onmessage = ({ data }: MessageEvent<Scenery>) => {
      worker.terminate();
      resolve(data);
    };
    worker.onerror = (event) => { worker.terminate(); reject(new Error(event.message)); };
    worker.postMessage(specs);
  });

const loadCats = async () => {
  const response = await fetch(catsFile);
  if (!response.ok) throw new Error(`cats.bin: ${response.status}`);
  return unpackCats(await response.arrayBuffer());
};

export class Stage {
  pointer: { x: number; y: number } | null = null;
  private readonly scene = new Scene();
  private readonly camera = new PerspectiveCamera(FIELD, 1, 1, 200);
  private readonly shadow = new Shadow();
  private readonly outline = new Outline(color.ink);
  private readonly focus = new Vector3();
  private clearing: Clearing = { left: 0, top: 0, width: 1, height: 1, veil: [-2, -1] };
  private readonly resolution = new Resolution();
  private readonly size = { width: 1, height: 1, density: 1 };
  private smooth = false;

  private constructor(
    private readonly renderer: WebGLRenderer,
    private readonly planet: Planet,
    private readonly sky: Sky,
    private readonly orbit: Orbit,
  ) {
    this.scene.add(planet, sky, orbit);
    this.scene.matrixWorldAutoUpdate = true;
  }

  /** Throws when the browser has no WebGL 2, so the page can keep its picture. */
  static async open(canvas: HTMLCanvasElement, specs: World[], preserve = false) {
    const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: preserve });
    renderer.autoClear = false;
    renderer.setClearColor(0, 0);
    const [{ city, worlds }, cats] = await Promise.all([loadCity(specs), loadCats()]);
    return new Stage(
      renderer,
      new Planet(city, cats),
      new Sky(toGeometry(city.moon), toGeometry(city.saturn)),
      new Orbit(city, cats, worlds, specs),
    );
  }

  /** Release the unused context if the static fallback won the startup race. */
  dispose() {
    this.renderer.dispose();
    this.renderer.forceContextLoss();
  }

  resize(width: number, height: number, ratio: number, { smooth = false, paused = false } = {}) {
    this.size.width = width;
    this.size.height = height;
    this.resolution.resize(width, height, ratio);
    this.smooth = smooth;
    this.resizeBuffers(paused ? this.resolution.maximum : this.resolution.density);
  }

  trackFrame(seconds: number) {
    this.resolution.sample(seconds);
    if (this.size.density !== this.resolution.density) this.resizeBuffers(this.resolution.density);
  }

  private resizeBuffers(density: number) {
    const { width, height } = this.size;
    this.size.density = density;
    this.renderer.setDrawingBufferSize(width, height, density);
    const canvas = this.renderer.domElement;
    this.outline.resize(canvas.width, canvas.height, this.smooth);
  }

  clear(clearing: Clearing) {
    this.clearing = clearing;
    this.outline.veil = clearing.veil;
  }

  private aim({ lat, lon, tilt, bank, opening = 0, drop = 0, side = 0, frame, lift, closeness }: Shot) {
    const { width, height, density } = this.size;
    const { clearing } = this;
    this.planet.rotation.set((tilt - (90 - lat)) * DEGREE, -lon * DEGREE, 0, 'XYZ');
    this.planet.updateMatrixWorld();

    const up = tilt * DEGREE;
    const reach = (RADIUS + lift) * closeness;
    this.focus.set(0, Math.cos(up) * reach + (1 - closeness) * lift, Math.sin(up) * reach);

    const slope = Math.tan((FIELD / 2) * DEGREE);
    const narrow = clearing.height < 1;
    const fit = Math.max(1 / clearing.height, height / (clearing.width * width));
    const cover = narrow ? Math.max(1.15, height / (1.56 * width)) : 1;
    const fitted = frame * (fit + (cover - fit) * opening);
    const distance = fitted / (2 * slope);
    this.camera.aspect = width / height;
    this.camera.near = Math.max(1, distance - 26);
    this.camera.far = distance + 130;
    this.camera.position.set(this.focus.x, this.focus.y + distance * 0.09, this.focus.z + distance);
    this.camera.lookAt(this.focus);
    this.camera.rotateZ(bank * DEGREE);
    this.camera.setViewOffset(
      width,
      height,
      (0.5 - clearing.left - clearing.width / 2) * (1 - 2 * side) * width,
      ((0.5 - clearing.top - clearing.height / 2) * (1 - opening) - drop + (narrow ? 0.035 : 0) * opening) * height,
      width,
      height,
    );
    this.camera.updateMatrixWorld();

    const spread = distance / 40;
    const drift = Math.sin(lon * DEGREE * 0.5);
    this.sky.moon.position.set((-8.4 - 3 * drift) * spread, this.focus.y + (9 + drift) * spread, -26);
    this.sky.saturn.position.set((13 - 4 * drift) * spread, this.focus.y + (11 - 2 * drift) * spread, -34);
    const moon = this.sky.moon;
    const saturn = this.sky.saturn;
    const reachX = 2 * slope * width / height;
    moon.position.lerp(new Vector3(-0.37 * reachX * (distance + 26), this.focus.y - 4.9, -26), opening);
    saturn.position.lerp(new Vector3(0.36 * reachX * (distance + 34), this.focus.y - 5.7, -34), opening);
    const scale = Math.min(1, width / height);
    moon.scale.setScalar(1 + opening * (0.39 * scale - 1));
    saturn.scale.setScalar(1 + opening * (0.77 * scale - 1));
    const pixelsPerUnit = height / (2 * slope * distance);
    this.outline.width = Math.max(1.6, density * Math.min(2.1, 0.55 + pixelsPerUnit * 0.012));
  }

  draw(shot: Shot, time: number, step: number) {
    const { closeness, follow, frame } = shot;
    this.planet.visible = this.sky.moon.visible = this.sky.saturn.visible = true;
    this.orbit.visible = false;
    this.aim(shot);
    this.planet.update(time, step, { camera: this.camera, focus: shot, closeness, follow, pointer: this.pointer });
    this.sky.update(time, shot.lon * DEGREE, this.size.density);
    light.uTime.value = time;
    this.sky.visible = false;
    this.shadow.render(this.renderer, this.scene, this.focus, Math.min(11.5, frame * 0.8));
    this.sky.visible = true;
    this.outline.render(this.renderer, this.scene, this.camera);
  }

  fly(flight: Flight, time: number, center = false) {
    const { width, height, density } = this.size;
    const narrow = this.clearing.height < 1;
    const span = center
      ? 7.35
      : narrow
        ? Math.max(16.1, (6.75 * height) / width)
        : Math.max(8.15, (11.7 * height) / width);
    const distance = span / (2 * Math.tan((FIELD * DEGREE) / 2));
    this.focus.set(0, 0, 0);
    this.camera.position.set(0, 0, distance);
    this.camera.lookAt(this.focus);
    this.camera.near = 1;
    this.camera.far = distance + 128;
    this.camera.setViewOffset(
      width,
      height,
      narrow || center ? 0 : -0.198 * width,
      (narrow ? 0.22 : 0.061) * height,
      width,
      height,
    );
    this.camera.updateMatrixWorld();
    this.planet.visible = this.sky.moon.visible = this.sky.saturn.visible = false;
    this.orbit.visible = true;
    // At the far end of a flight the planet is six units behind the focus.
    // Allow for the off-centre camera and the outermost moon on either side.
    const exitDistance = 0.7 * span * (width / height) * (1 + 6 / distance) + 4.5;
    const skyPosition = this.orbit.update(flight, time, this.pointer, exitDistance);
    for (const lamp of light.uLamps.value) lamp.set(0, 0, 0, 0);
    this.sky.update(time, skyPosition * 0.86, density);
    this.outline.width = (narrow ? 1.34 : 1.82) * density;
    this.sky.visible = false;
    this.shadow.render(this.renderer, this.scene, this.focus, 5);
    this.sky.visible = true;
    this.outline.render(this.renderer, this.scene, this.camera);
  }

  activateProject(action: Action, time: number) {
    this.planet.activate(action, time);
  }

  rollDie(time: number, value: number, animate: boolean) {
    this.planet.roll.begin(time, value, animate);
  }

  overDie(pointer: { x: number; y: number }) {
    const ray = new Raycaster();
    ray.setFromCamera(new Vector2(pointer.x, pointer.y), this.camera);
    return ray.intersectObject(this.planet.die, false).length > 0;
  }

  overAlan(pointer: { x: number; y: number }) {
    const head = this.planet.alan.head.getWorldPosition(new Vector3()).project(this.camera);
    return Math.hypot((head.x - pointer.x) * this.camera.aspect, head.y - pointer.y) < 0.21;
  }
  wave(time: number) {
    this.planet.alan.wave(time);
  }

  resident(coat?: Coat, picnic = false) {
    const cat = this.planet.resident(coat, picnic);
    if (!cat?.visible || !this.faces(cat)) return;
    const point = cat.head.getWorldPosition(new Vector3()).project(this.camera);
    return { cat, x: (point.x + 1) * this.size.width / 2, y: (1 - point.y) * this.size.height / 2 };
  }

  /** The cat under a point on the screen, in the same units as `pointer`. */
  catAt({ x, y }: { x: number; y: number }): Cat | undefined {
    const spot = new Vector3();
    return this.planet.cats.find((cat) => {
      if (!cat.visible) return false;
      cat.getWorldPosition(spot);
      const depth = spot.distanceTo(this.camera.position);
      const reach = (cat.scale.y * 1.1) / (depth * Math.tan((FIELD / 2) * DEGREE));
      cat.localToWorld(spot.set(0, 0.95, 0)).project(this.camera);
      return Math.hypot((spot.x - x) * this.camera.aspect, spot.y - y) < reach && this.faces(cat);
    });
  }

  private faces(cat: Cat) {
    const spot = cat.getWorldPosition(new Vector3());
    return spot.clone().normalize().dot(this.camera.position.clone().sub(spot).normalize()) > -0.1;
  }
}
