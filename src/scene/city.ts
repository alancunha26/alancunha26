import { astronautHead, suit, sleeve } from './astronaut';
import { rocketBody, jet, smallWorld } from './spacecraft';
import { Matrix4, Vector3 } from 'three';
import { direction, RADIUS, sites, standing, stopLongitude, TRACK_LIFT, type Site, type Spot } from './globe';
import { dice } from './dice';
import { Kit } from './kit';
import { color } from './palette';
import { flat, launchPad, library, observatory, party, picnic, pond, stop, stops } from './places';
import { bush, house, icons, lamp, sakura } from './props';

const TAU = Math.PI * 2;

const layTrack = (kit: Kit) => {
  const steps = 144;
  for (let i = 0; i < steps; i++)
    kit.within(standing({ lat: 0, lon: (i / steps) * 360 }), () => {
      const length = (TAU * RADIUS) / steps;
      kit.box([length * 1.03, 0.1, 1.05], color.slate, { at: [0, -0.02, 0], part: 38 });
      for (const z of [-0.62, 0.62]) kit.box([length * 1.03, 0.14, 0.14], color.stone, { at: [0, -0.02, z], part: 37 });
      for (const z of [-0.2, 0.2]) kit.box([length * 1.04, 0.05, 0.035], color.mist, { at: [0, TRACK_LIFT, z], part: 36 });
      kit.box([0.09, 0.03, 0.66], '#5b5f86', { at: [0, TRACK_LIFT - 0.015, 0] });
    });
};

/** A flat band along the ground between two spots. */
const road = (kit: Kit, from: Site, to: Site, width: number) => {
  const [start, end] = [direction(from), direction(to)];
  const steps = Math.ceil(start.angleTo(end) / 0.06);
  const axis = new Vector3().crossVectors(start, end).normalize();
  for (let i = 0; i < steps; i++) {
    const up = start.clone().applyAxisAngle(axis, ((i + 0.5) / steps) * start.angleTo(end));
    const ahead = new Vector3().crossVectors(axis, up);
    const frame = new Matrix4().makeBasis(axis, up, ahead).setPosition(up.multiplyScalar(RADIUS));
    const length = (start.angleTo(end) * RADIUS) / steps;
    kit.within(frame, () => {
      kit.box([width, 0.05, length * 1.04], '#59639a', { at: [0, -0.01, 0], part: 38 });
      if (i % 2) kit.box([0.06, 0.012, length * 0.6], color.mist, { at: [0, 0.04, 0], part: 38 });
    });
  }
};

const poles = (kit: Kit) => {
  const count = 20;
  const tops: Spot[] = [];
  for (let i = 0; i < count; i++) {
    const frame = standing({ lat: -6.4, lon: (i / count) * 360 + 6 });
    kit.within(frame, () => {
      kit.drum(0.035, 1.75, color.bark, { at: [0, -0.1, 0] }, { sides: 8 });
      kit.box([0.05, 0.05, 0.6], color.bark, { at: [0, 1.48, 0] });
      for (const z of [-0.24, 0.24]) kit.drum(0.028, 0.07, color.paper, { at: [0, 1.53, z] }, { sides: 8 });
      if (i % 3 === 0) kit.drum(0.1, 0.24, color.stone, { at: [0.1, 1.12, 0] }, { sides: 12 });
    });
    for (const z of [-0.24, 0.24]) tops.push(new Vector3(0, 1.6, z).applyMatrix4(frame).toArray() as unknown as Spot);
  }
  for (let i = 0; i < count; i++)
    for (const wire of [0, 1]) {
      const [from, to] = [tops[i * 2 + wire]!, tops[((i + 1) % count) * 2 + wire]!];
      const middle = [0, 1, 2].map((axis) => ((from[axis]! + to[axis]!) / 2) * 0.982) as unknown as Spot;
      kit.tube([from, middle, to], 0.011, color.ink, {}, 4);
    }
};

const patches = (kit: Kit) => {
  const roll = dice(11);
  for (let i = 0; i < 80; i++) {
    const tone = roll.chance(0.5) ? '#477f83' : '#37626f';
    const size = roll.between(0.5, 1.4);
    kit.within(standing({ lat: roll.between(-80, 75), lon: roll.between(0, 360) }, roll.between(0, TAU)), () => {
      for (const [x, z, scale] of [[0, 0, 1], [0.7, 0.3, 0.62], [-0.6, 0.35, 0.55]] as const) {
        const [radius, away] = [size * scale, Math.hypot(x, z) * size];
        kit.disc(radius, tone, { at: [x * size, 0.03 - away ** 2 / (2 * RADIUS), z * size], turn: [(z * size) / RADIUS, 0, (-x * size) / RADIUS], part: 32 }, { sides: 24, bend: radius ** 2 / (2 * RADIUS) + 0.012 });
      }
    });
  }
};

const near = (site: Site, taken: readonly (readonly [Site, number])[]) =>
  taken.some(([other, reach]) => direction(site).angleTo(direction(other)) * RADIUS < reach);

const buildGround = () => {
  const kit = new Kit();
  const roll = dice(7);
  kit.ball(RADIUS, color.grass, { part: 32 }, 96);
  patches(kit);
  layTrack(kit);
  poles(kit);

  const taken: [Site, number][] = [
    [sites.observatory, 3.2],
    [sites.sloparty, 3],
    [sites.dotfiles, 3.1],
    [sites.importers, 3],
    [sites.picnic, 3.4],
  ];
  for (const [site, build] of [
    [sites.observatory, observatory],
    [sites.sloparty, party],
    [sites.dotfiles, flat],
    [sites.importers, library],
    [sites.picnic, picnic],
  ] as const) {
    if (site.lat > 0 && site.lat < 90) road(kit, { lat: 68, lon: site.lon }, { lat: 6, lon: site.lon }, 0.62);
    kit.within(standing(site), () => build(kit, roll));
  }

  const put = (lat: number, lon: number, reach: number, build: () => void, yaw = 0) => {
    if (near({ lat, lon }, taken)) return;
    taken.push([{ lat, lon }, reach]);
    kit.within(standing({ lat, lon }, yaw), build);
  };

  stops.forEach((each, i) => {
    kit.within(standing({ lat: 6.7, lon: stopLongitude(i) }), () => stop(kit, each));
    put(15.5, stopLongitude(i), 1.75, () => each.building(kit, roll));
  });

  put(38, 62, 2, () => launchPad(kit));
  put(40, 180, 1.8, () => pond(kit));
  put(39, 300, 1.7, () => kit.within({ size: 1.1 }, () => sakura(kit, roll, 2.2)));

  for (const [lat, count, shift] of [[15, 22, 4], [-14.5, 22, 0], [-28, 18, 9], [58, 9, 20], [27, 16, 12], [-43, 14, 5], [-58, 9, 14], [-74, 5, 0], [48, 14, 7]] as const)
    for (let i = 0; i < count; i++) {
      const lon = shift + (i / count) * 360 + roll.between(-3, 3);
      const south = lat < 0;
      if (roll.chance(Math.abs(lat) > 45 || lat === 27 ? 0.45 : 0.72)) put(lat, lon, 1.62, () => kit.within({ size: south ? 1.02 : 0.95 }, () => house(kit, roll)), roll.between(-0.12, 0.12));
      else put(lat, lon, 1.3, () => sakura(kit, roll, roll.between(1.2, 1.8)));
    }
  for (let i = 0; i < 160; i++) {
    const [lat, lon] = [roll.between(-78, 72), roll.between(0, 360)];
    if (Math.abs(lat) < 9) continue;
    if (i % 5 === 0) put(lat, lon, 0.75, () => lamp(kit, roll.between(1.2, 1.5), roll.pick([color.lamp, color.yellow, color.orange])));
    else if (i % 5 === 1) put(lat, lon, 0.85, () => sakura(kit, roll, roll.between(0.8, 1.2)));
    else put(lat, lon, 0.62, () => bush(kit, roll, roll.between(0.18, 0.32)));
  }
  return kit.build();
};

const buildTram = () => {
  const kit = new Kit();
  for (const car of [0, 1]) {
    const tone = car ? color.pink : color.blue;
    kit.within({ at: [(car - 0.5) * -1.62, 0, 0] }, () => {
      kit.box([1.46, 0.14, 0.58], color.slate, { at: [0, 0.1, 0] });
      kit.box([1.5, 0.38, 0.66], tone, { at: [0, 0.2, 0] });
      kit.box([1.52, 0.05, 0.69], color.paper, { at: [0, 0.54, 0] });
      kit.box([1.46, 0.36, 0.62], color.paper, { at: [0, 0.58, 0] });
      for (const z of [-0.315, 0.315])
        for (const x of [-0.52, -0.175, 0.175, 0.52]) kit.box([0.27, 0.25, 0.03], color.lamp, { at: [x, 0.635, z], glow: 1 });
      for (const x of [-0.735, 0.735]) kit.box([0.03, 0.25, 0.46], color.lamp, { at: [x, 0.635, 0], glow: 1 });
      kit.box([1.54, 0.08, 0.7], tone, { at: [0, 0.94, 0] });
      kit.box([0.5, 0.08, 0.34], color.stone, { at: [-0.2, 1.02, 0] });
      for (const x of [-0.45, 0.45]) for (const z of [-0.24, 0.24]) kit.drum(0.1, 0.06, color.ink, { at: [x, 0.08, z - 0.03], turn: [Math.PI / 2, 0, 0] }, {});
      kit.within({ at: [car ? -0.2 : 0.2, 0.38, 0.345], size: [0.2, 0.2, 1] }, () => kit.cut(icons.paw(), 0.02, color.paper));
    });
  }
  for (const z of [-0.2, 0.2]) kit.ball(0.06, color.lamp, { at: [1.57, 0.38, z], glow: 1 }, 10);
  kit.box([0.16, 0.1, 0.12], color.ink, { at: [0, 0.2, 0] });
  return kit.build();
};

const buildDie = () => {
  const kit = new Kit();
  const golden = (1 + Math.sqrt(5)) / 2;
  const corners = [[-1, golden, 0], [1, golden, 0], [-1, -golden, 0], [1, -golden, 0], [0, -1, golden], [0, 1, golden], [0, -1, -golden], [0, 1, -golden], [golden, 0, -1], [golden, 0, 1], [-golden, 0, -1], [-golden, 0, 1]].map(([x, y, z]) => new Vector3(x, y, z).setLength(0.5));
  const faces = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]] as const;
  for (const [i, face] of faces.entries()) kit.triangle(face.map((corner) => corners[corner]!.toArray()) as unknown as [Spot, Spot, Spot], i % 3 ? color.violet : '#d6bbff');
  return kit.build();
};

const buildBalloons = () => {
  const kit = new Kit();
  const tones = [color.red, color.yellow, color.cyan, color.pink, color.violet, color.mint];
  for (const [i, tone] of tones.entries()) {
    const [angle, reach] = [(i / tones.length) * TAU, i % 2 ? 0.34 : 0.2];
    const top: Spot = [Math.cos(angle) * reach, 1.5 + (i % 3) * 0.24, Math.sin(angle) * reach];
    kit.ball(0.2, tone, { at: top, size: [1, 1.18, 1] }, 18);
    kit.drum(0.045, 0.05, tone, { at: [top[0], top[1] - 0.27, top[2]] }, { top: 0.01, sides: 8 });
    kit.ball(0.04, '#ffffff', { at: [top[0] - 0.07, top[1] + 0.1, top[2] + 0.15], glow: 1 }, 8);
    kit.tube([[0, 0, 0], [top[0] * 0.5, top[1] * 0.5, top[2] * 0.5], [top[0], top[1] - 0.26, top[2]]], 0.008, color.mist, {}, 4);
  }
  return kit.build();
};

const buildDisco = () => {
  const kit = new Kit();
  for (let row = 0; row < 7; row++) {
    const tilt = ((row + 0.5) / 7) * Math.PI;
    const count = Math.max(4, Math.round(Math.sin(tilt) * 14));
    for (let i = 0; i < count; i++)
      kit.within({ turn: [0, (i / count) * TAU + row * 0.3, 0] }, () =>
        kit.within({ turn: [tilt, 0, 0] }, () =>
          kit.box([0.11, 0.03, 0.115], [color.paper, color.cyan, color.pink, color.mist, color.violet][(i * 3 + row * 2) % 5]!, { at: [0, 0.26, 0], glow: (i + row) % 4 === 0 ? 1 : 0.0 }),
        ),
      );
  }
  kit.ball(0.27, color.slate, {}, 14);
  return kit.build();
};

const buildCloud = (seed: number) => {
  const kit = new Kit();
  const roll = dice(seed);
  for (const [x, y, r] of [[0, 0, 0.62], [0.62, -0.1, 0.46], [-0.64, -0.12, 0.44], [0.25, 0.26, 0.46], [-0.3, 0.2, 0.42], [1.08, -0.22, 0.28], [-1.08, -0.24, 0.26]] as const)
    kit.puff(r * roll.between(0.92, 1.08), '#b9c4ee', { at: [x, y, 0], size: [1, 0.78, 0.8], part: 33 });
  return kit.build();
};

const buildSatellite = () => {
  const kit = new Kit();
  kit.box([0.4, 0.4, 0.6], color.paper, { at: [0, -0.2, 0] });
  kit.box([0.42, 0.1, 0.62], color.orange, { at: [0, -0.05, 0] });
  for (const side of [-1, 1]) {
    kit.box([0.25, 0.04, 0.04], color.mist, { at: [side * 0.32, 0, 0] });
    for (let i = 0; i < 3; i++) kit.box([0.3, 0.02, 0.5], '#4d6fd6', { at: [side * (0.6 + i * 0.32), 0, 0], turn: [0.5, 0, 0] });
  }
  kit.lathe([[0.01, 0], [0.16, 0.05], [0.26, 0.16], [0.22, 0.16], [0.01, 0.04]], color.paper, { at: [0, -0.24, 0], turn: [Math.PI, 0, 0] });
  kit.ball(0.05, color.red, { at: [0, 0.3, 0], glow: 0.72 }, 8);
  kit.drum(0.012, 0.12, color.mist, { at: [0, 0.2, 0] });
  return kit.build();
};

const buildPage = () => {
  const kit = new Kit();
  kit.box([0.34, 0.012, 0.44], color.cream);
  for (let i = 0; i < 5; i++) kit.box([0.22 - (i % 2) * 0.06, 0.004, 0.022], i % 3 ? '#9b86a8' : color.blue, { at: [-0.02 - (i % 2) * 0.03, 0.013, -0.14 + i * 0.07] });
  return kit.build();
};

const buildPetal = () => {
  const kit = new Kit();
  kit.disc(0.065, '#ffbfdc', { size: [1, 1, 0.58], glow: 1 }, { sides: 8, bend: 0.016 });
  return kit.build();
};

const buildMoon = () => {
  const kit = new Kit();
  const roll = dice(4);
  kit.ball(5, '#f6e7c8', { part: 1 }, 64);
  for (let i = 0; i < 16; i++) {
    const size = roll.between(0.3, 1.05);
    kit.within({ turn: [roll.between(-1.1, 1.1), roll.between(-1.3, 1.3), 0] }, () => {
      kit.disc(size, '#d9c19c', { at: [0, 0, 5.03], turn: [Math.PI / 2, 0, 0], part: 3 }, { sides: 30, bend: size ** 2 / 10 });
      kit.disc(size * 0.78, '#e9d5b0', { at: [size * 0.12, -size * 0.12, 5.045], turn: [Math.PI / 2, 0, 0], part: 3 }, { sides: 30, bend: size ** 2 / 16 });
    });
  }
  return kit.build();
};

const buildSaturn = () => {
  const kit = new Kit();
  kit.ball(2, '#e2a084', {}, 40);
  for (const [y, tone] of [[0.75, '#f0bd98'], [0.1, '#c97f77'], [-0.7, '#f0bd98']] as const)
    kit.drum(Math.sqrt(4 - y * y) + 0.03, 0.32, tone, { at: [0, y - 0.16, 0], part: 3 }, { sides: 40 });
  for (const [inner, outer, tone] of [[2.7, 3.35, color.violet], [3.5, 3.95, color.pink]] as const) {
    kit.lathe([[inner, 0], [outer, 0]], tone, {}, 72);
  }
  return kit.build();
};

/** Everything the scene shows except the cats. */
export const buildCity = () => ({
  alan: astronautHead(),
  suit: suit(),
  sleeve: sleeve(),
  rocket: rocketBody(),
  flame: jet(),
  world0: smallWorld(0),
  world1: smallWorld(1),
  world2: smallWorld(2),
  world3: smallWorld(3),
  world4: smallWorld(4),
  ground: buildGround(),
  tram: buildTram(),
  die: buildDie(),
  disco: buildDisco(),
  balloons: buildBalloons(),
  satellite: buildSatellite(),
  page: buildPage(),
  petal: buildPetal(),
  moon: buildMoon(),
  saturn: buildSaturn(),
  cloudA: buildCloud(3),
  cloudB: buildCloud(8),
  cloudC: buildCloud(21),
});

export type City = ReturnType<typeof buildCity>;
