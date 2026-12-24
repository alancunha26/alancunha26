import { planets, type World } from '../data/models';
import type { Solid } from './kit';
import { Group, Mesh } from 'three';
import { Cat, type CatShapes } from './cats';
import type { City } from './city';
import { createInkMaterial } from './ink';
import { toGeometry } from './planet';
import { FlightPath, type Flight } from './flight-path';

export class Orbit extends Group {
  private readonly ship = new Group();
  private readonly pilot: Cat;
  private readonly embers: Mesh[];
  private readonly exhaust: Mesh;
  private readonly worlds: {
    body: Mesh;
    moons: Mesh[];
    spec: (typeof planets)[World];
    start: number;
    end: number;
    offset: number;
  }[];
  private readonly path = new FlightPath();

  constructor(city: City, cats: CatShapes, solids: Solid[], specs: World[]) {
    super();
    const material = createInkMaterial();
    const mesh = (name: keyof City) => new Mesh(toGeometry(city[name]), material);
    const moon = mesh('moon');
    this.worlds = solids.map((solid, i) => {
      const spec = planets[specs[i]!];
      const body = new Mesh(toGeometry(solid), material);
      const moons = Array.from({ length: spec.moons }, (_, j) => {
        const satellite = moon.clone();
        satellite.scale.setScalar(0.038 - 0.007 * j);
        return satellite;
      });
      for (const satellite of moons) body.add(satellite);
      body.visible = false;
      this.add(body);
      return { body, moons, spec, start: 1, end: 0, offset: 1 };
    });
    this.exhaust = mesh('flame');
    this.exhaust.position.y = -1.19;
    this.pilot = new Cat(cats, { coat: 'seal', pose: 'sit' });
    this.pilot.children.forEach((part) => (part.visible = part === this.pilot.head));
    this.pilot.head.position.set(0, 0.17, 0.825);
    this.pilot.head.scale.setScalar(0.59);
    const spark = mesh('petal');
    this.embers = Array.from({ length: 21 }, () => spark.clone());
    this.ship.add(mesh('rocket'), this.exhaust, this.pilot, ...this.embers);
    this.add(this.ship);
  }

  update(flight: Flight, time: number, pointer: { x: number; y: number } | null, exitDistance: number) {
    const { from, to, progress: t, turn } = flight;
    const { departing, dir, pose } = this.path.advance(flight);
    const { arc, height, bank, boost } = pose;
    const glide = t * t * (3 - 2 * t);
    if (departing) {
      this.worlds.forEach((world, index) => {
        if (from === -1) world.body.visible = false;
        world.start = world.body.visible ? world.offset : dir;
        if (index === to) {
          world.body.visible = true;
          world.end = 0;
        } else if (world.end === 0) world.end = -dir;
      });
    }
    this.worlds.forEach((world, index) => {
      const { body, start, end, moons, spec } = world;
      if (!body.visible) return;
      const d = (world.offset = start + (end - start) * glide);
      if (t === 1 && index !== to) {
        body.visible = false;
        return;
      }
      body.position.set(0.34 + d * exitDistance, -1.12 - Math.abs(d) * 3, -Math.abs(d) * 6);
      body.rotation.set(
        0.15 + Math.cos(time * 0.5) * 0.035,
        turn + 0.16 * Math.sin(time * 0.42) + d * 2,
        -0.27 - Math.sin(time * 0.37) * 0.07 + d,
      );
      moons.forEach((moon, i) => {
        const angle = (spec.seed % 100) + time * (0.46 - i * 0.09) + i * 2.1;
        const radius = (spec.rings ? 3.08 : 2.58) + 0.23 * i;
        const tilt = -0.42 + i * 0.49;
        moon.position.set(
          Math.cos(angle) * radius * Math.cos(tilt),
          Math.cos(angle) * radius * Math.sin(tilt) + Math.sin(angle) * 0.52,
          Math.sin(angle) * radius,
        );
        moon.rotation.y = angle;
      });
    });
    const ship = this.ship;
    ship.position.set(
      -1.47 + arc * 1.22 + Math.sin(time * 0.65) * 0.095,
      1.48 + height + 0.095 * Math.sin(time * 1.64),
      0.44 + arc * 1.3,
    );
    ship.rotation.set(0.035, 0.11 * Math.sin(time * 0.88), -0.55 - 0.065 * Math.cos(time * 1.53) + bank);
    ship.scale.setScalar(0.69 + 0.26 * arc);
    this.exhaust.scale.y = 0.57 + boost * 1.34 + 0.11 * Math.sin(time * 26) + 0.065 * Math.sin(time * 38);
    this.embers.forEach((ember, i) => {
      const age = (time * (0.9 + 0.12 * (i % 4)) + i * 0.61) % 1;
      const drift = Math.sin(i * 73 + time * 2.4);
      ember.position.set(
        drift * (0.12 + age * 0.5),
        -1.68 - boost * 1.55 - age * (1.6 + boost * 2.8),
        0.12 + Math.cos(i * 6.6) * 0.21,
      );
      ember.rotation.set(Math.PI / 2, 0, drift);
      ember.scale.setScalar((1 - age) * (i % 3 ? 0.86 : 1.5));
    });
    this.pilot.gaze.set(pointer?.x ?? Math.sin(time) * 0.6, pointer?.y ?? 0);
    this.pilot.update(time, 0.14);
    return pose.sky;
  }
}
