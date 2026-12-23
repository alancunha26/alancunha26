import { sites, stopLongitude } from './globe';
import type { Clearing, Shot } from './stage';

const close = { tilt: 31, bank: 0, frame: 6.5, lift: 1, closeness: 1, follow: 0 };

const shots: Record<string, Shot> = {
  home: { ...sites.observatory, lon: -10, tilt: 10, bank: 0, frame: 11.9, lift: 10.05, closeness: 0, follow: 0, opening: 1 },
  sloparty: { ...sites.sloparty, ...close },
  dotfiles: { ...sites.dotfiles, ...close, frame: 6.3 },
  importers: { ...sites.importers, ...close, frame: 6.6, lift: 1.2 },
  // One full turn after the first projects, so the planet never spins back.
  contact: { ...sites.picnic, ...close, lon: sites.picnic.lon + 360, tilt: 33, frame: 7, lift: 1.2 },
};

export const shotFor = (name: string): Shot => {
  const shot = shots[name];
  if (shot) return shot;
  const stop = /^stop-(\d+)$/.exec(name);
  if (!stop) throw new Error(`Unknown shot: ${name}`);
  return { ...close, lat: 9, lon: stopLongitude(Number(stop[1])), frame: 5.9, lift: 0.9, follow: 1 };
};

const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (t: number) => t * t * (3 - 2 * t);

/** Stays on each shot for a while, then travels. */
const travel = (t: number) => smooth(Math.min(1, Math.max(0, (t - 0.1) / 0.8)));

const dive = { lat: 4, lon: -12, tilt: 1, bank: -8, frame: 14, lift: 0, closeness: 0 };
const orbit = { lat: 4, lon: 0, tilt: -10, bank: -8, frame: 7, lift: 0.6, closeness: 0 };
const approach = { lat: 0, lon: 0, tilt: 12, bank: -5, frame: 4, lift: 0, closeness: 0 };
const rails = { lat: -9, lon: 0, tilt: 12, bank: 2, frame: -1.35, lift: -0.18, closeness: 0 };
const picnic = { lat: 7, lon: 0, tilt: 4, bank: 8, frame: 21, lift: -1.05, closeness: -1 };

const pathBetween = (from: Shot, to: Shot) => {
  if (!from.closeness) return dive;
  if (from.follow) return to.follow ? rails : picnic;
  return to.follow ? approach : orbit;
};

/** Turns a scroll position into a camera shot. Each section on the page names its shot in `data-shot`. */
export class Journey {
  private readonly sections: { element: HTMLElement; shot: Shot; middle: number }[];
  private narrow = false;

  constructor(elements: Iterable<HTMLElement>) {
    this.sections = [...elements].map((element) => ({
      element,
      shot: { ...shotFor(element.dataset.shot ?? ''), side: element.dataset.shot === 'home' ? 0.5 : Number(element.dataset.side === 'right') },
      middle: 0,
    }));
  }

  /** A narrow screen shows the scene above the text, so there a section starts at its top edge. */
  measure() {
    const { innerWidth, innerHeight, scrollY } = window;
    this.narrow = !isWide(innerWidth, innerHeight);
    const end = document.documentElement.scrollHeight - innerHeight / 2;
    for (const section of this.sections) {
      const { top, height } = section.element.getBoundingClientRect();
      section.middle = Math.min(end, top + scrollY + (this.narrow ? innerHeight : height) / 2);
    }
  }

  /** 0 at the first section, 1 at the second, and so on. */
  position(scroll: number, viewport: number) {
    const last = this.sections.length - 1;
    const line = scroll + viewport / 2;
    const next = this.sections.findIndex(({ middle }) => middle > line);
    if (next === 0) return 0;
    if (next === -1) return last;
    const [from, to] = [this.sections[next - 1]!.middle, this.sections[next]!.middle];
    const span = this.narrow ? Math.min(to - from, viewport * 0.66) : to - from;
    return next - Math.min(1, (to - line) / span);
  }

  atStop(index: number) {
    const offset = window.scrollY + window.innerHeight / 2 - this.sections[index]!.middle;
    return Math.abs(offset) < window.innerHeight * (this.narrow ? 0.1 : 0.18);
  }

  shotAt(position: number): Shot {
    const index = Math.min(Math.floor(position), this.sections.length - 2);
    const [from, to] = [this.sections[index]!.shot, this.sections[index + 1]!.shot];
    const progress = position - index;
    const t = travel(progress);
    const path = pathBetween(from, to);
    const arc = 4 * t * (1 - t);
    return {
      lat: mix(from.lat, to.lat, t) + arc * path.lat,
      lon: mix(from.lon, to.lon, t) + arc * path.lon,
      tilt: mix(from.tilt, to.tilt, t) + arc * path.tilt,
      opening: mix(from.opening ?? 0, to.opening ?? 0, t),
      bank: arc * path.bank,
      frame: mix(from.frame, to.frame, t) + arc * path.frame,
      lift: mix(from.lift, to.lift, t) + arc * path.lift,
      closeness: mix(from.closeness, to.closeness, t) + arc * path.closeness,
      follow: mix(from.follow, to.follow, t),
      side: this.narrow ? 0 : mix(from.side ?? 0, to.side ?? 0, t),
      drop: this.narrow ? 0.28 * Math.sin(Math.PI * progress) ** 2 : 0,
    };
  }
}

/** Matches the media query in Home.astro. */
const isWide = (width: number, height: number) => width >= 900 && width > height;

/** The wide view mirrors this rectangle when the text sits on the right. */
export const clearingFor = (width: number, height: number): Clearing =>
  isWide(width, height)
    ? { left: 0.42, top: 0, width: 0.58, height: 1, veil: [-2, -1] }
    : { left: 0, top: 0.07, width: 1, height: 0.46, veil: [-2, -1] };
