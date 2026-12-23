import { Group, Mesh } from 'three';
import { Cat, type CatShapes } from './cats';
import type { City } from './city';
import { createInkMaterial } from './ink';
import { toGeometry } from './planet';

export interface Flight {
  from: number;
  to: number;
  progress: number;
  turn: number;
}

export class Orbit extends Group {
  private readonly ship = new Group();
  private readonly pilot: Cat;
  private readonly embers: Mesh[];
  private readonly exhaust: Mesh;
  private readonly worlds: Mesh[];

  constructor(city: City, cats: CatShapes) {
    super();
    const material = createInkMaterial();
    const mesh = (name: keyof City) => new Mesh(toGeometry(city[name]), material);
    this.worlds = [mesh('world0'), mesh('world1'), mesh('world2'), mesh('world3'), mesh('world4')];
    this.exhaust = mesh('flame');
    this.exhaust.position.y = -1.19;
    this.pilot = new Cat(cats, { coat: 'seal', pose: 'sit' });
    this.pilot.children.forEach((part) => (part.visible = part === this.pilot.head));
    this.pilot.head.position.set(0, 0.17, 0.825);
    this.pilot.head.scale.setScalar(0.59);
    const spark = mesh('petal');
    this.embers = Array.from({ length: 21 }, () => spark.clone());
    this.ship.add(mesh('rocket'), this.exhaust, this.pilot, ...this.embers);
    this.add(...this.worlds, this.ship);
  }

  update({ from, to, progress: t, turn }: Flight, time: number, pointer: { x: number; y: number } | null) {
    const launch = from === -1;
    const arc = Math.sin(t * Math.PI) ** 2;
    const dir = from > to ? -1 : 1;
    const boost = launch ? 1 - t : arc;
    const glide = t * t * (3 - 2 * t);
    this.worlds.forEach((body, index) => {
      body.visible = index === to || (index === from && t < 1);
      if (!body.visible) return;
      const d = index === to ? 1 - glide : -glide;
      body.position.set(0.34 + dir * d * 10, -1.12 - Math.abs(d) * 3, -Math.abs(d) * 6);
      body.rotation.set(
        0.15 + Math.cos(time * 0.5) * 0.035,
        turn + 0.16 * Math.sin(time * 0.42) + d * 2,
        -0.27 - Math.sin(time * 0.37) * 0.07 + d * dir,
      );
    });
    const ship = this.ship;
    const height = launch ? -8 * (1 - t) ** 4 + Math.sin(t * Math.PI) * 0.52 : arc * 0.32;
    ship.position.set(
      -1.47 + arc * 1.22 + Math.sin(time * 0.65) * 0.095,
      1.48 + height + 0.095 * Math.sin(time * 1.64),
      0.44 + arc * 1.3,
    );
    ship.rotation.set(
      0.035,
      0.11 * Math.sin(time * 0.88),
      -0.55 - 0.065 * Math.cos(time * 1.53) + 0.65 * (launch ? 1 - t : 0) - arc * (dir > 0 ? 0.88 : -2.02),
    );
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
  }
}
