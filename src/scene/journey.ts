import type { scenes, SceneName } from '../data/models';
import { sites, stopLongitude } from './globe';
import type { Clearing, Shot } from './stage';

const close = { tilt: 31, bank: 0, frame: 6.5, lift: 1, closeness: 1, follow: 0 };

type ProjectShot = (typeof scenes)[SceneName]['shot'];
const shots: Record<ProjectShot | 'home' | 'contact', Shot> = {
  home: {
    ...sites.observatory,
    lon: -10,
    tilt: 10,
    bank: 0,
    frame: 11.9,
    lift: 10.05,
    closeness: 0,
    follow: 0,
    opening: 1,
  },
  sloparty: { ...sites.sloparty, ...close },
  dotfiles: { ...sites.dotfiles, ...close, frame: 6.3 },
  importers: { ...sites.importers, ...close, tilt: 23, frame: 6.6, lift: 1.2 },
  // One full turn after the first projects, so the planet never spins back.
  contact: { ...sites.picnic, ...close, lon: sites.picnic.lon + 360, tilt: 33, frame: 7, lift: 1.2 },
};

export const shotFor = (name: string): Shot => {
  if (Object.hasOwn(shots, name)) return shots[name as keyof typeof shots];
  const stop = /^stop-(\d+)$/.exec(name);
  if (!stop) throw new Error(`Unknown shot: ${name}`);
  return { ...close, lat: 9, lon: stopLongitude(Number(stop[1])), frame: 5.9, lift: 0.9, follow: 1 };
};

const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (t: number) => t * t * (3 - 2 * t);

export const wide = (width: number, height: number) => width > height && (width >= 900 || height <= 555);
export const clearingFor = (width: number, height: number): Clearing =>
  wide(width, height)
    ? { left: 0.42, top: 0, width: 0.58, height: 1, veil: [-2, -1] }
    : { left: 0, top: 0.062, width: 1, height: 0.375, veil: [-2, -1] };

export const landing = (name: string): Shot => {
  const shot = shotFor(name);
  if (name === 'home') return { ...shot, side: 0.5 };
  return {
    ...shot,
    side: 0,
    tilt: name === 'contact' || name === 'sloparty' ? 29 : 23,
    frame: name === 'contact' ? 7.55 : 7.35,
    lift: name === 'contact' ? 1.38 : 1.52,
  };
};

export function travel(a: Shot, b: Shot, progress: number): Shot {
  const t = smooth(progress);
  const delta = ((b.lon - a.lon + 900) % 360) - 180;
  const arc = Math.sin(Math.PI * t);
  return {
    lat: mix(a.lat, b.lat, t) + arc * 8,
    lon: a.lon + delta * t,
    bank: 7 * arc * Math.sign(delta),
    frame: mix(a.frame, b.frame, t) + arc * (9 + Math.abs(delta) * 0.067),
    lift: mix(a.lift, b.lift, t),
    tilt: mix(a.tilt, b.tilt, t) - arc * 12,
    opening: mix(a.opening ?? 0, b.opening ?? 0, t),
    closeness: mix(a.closeness, b.closeness, t),
    side: mix(a.side ?? 0, b.side ?? 0, t),
    follow: 0,
  };
}
