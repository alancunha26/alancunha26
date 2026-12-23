import { sites, stopLongitude } from './globe';
import type { Clearing, Shot } from './stage';

const close = { tilt: 31, frame: 6.5, lift: 1, closeness: 1, follow: 0 };

const shots: Record<string, Shot> = {
  home: { ...sites.observatory, tilt: 14, frame: 16.6, lift: 4.7, closeness: 0, follow: 0 },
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
  return { lat: 9, lon: stopLongitude(Number(stop[1])), tilt: 31, frame: 5.9, lift: 0.9, closeness: 1, follow: 1 };
};

const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const smooth = (t: number) => t * t * (3 - 2 * t);

/** Stays on each shot for a while, then travels. */
const travel = (t: number) => smooth(Math.min(1, Math.max(0, (t - 0.16) / 0.68)));

/** Turns a scroll position into a camera shot. Each section on the page names its shot in `data-shot`. */
export class Journey {
  private readonly sections: { element: HTMLElement; shot: Shot; middle: number }[];

  constructor(elements: Iterable<HTMLElement>) {
    this.sections = [...elements].map((element) => ({ element, shot: shotFor(element.dataset.shot ?? ''), middle: 0 }));
  }

  /** A narrow screen shows the scene above the text, so there a section starts at its top edge. */
  measure() {
    const { innerWidth, innerHeight, scrollY } = window;
    for (const section of this.sections) {
      const { top, height } = section.element.getBoundingClientRect();
      section.middle = top + scrollY + (isWide(innerWidth, innerHeight) ? height : innerHeight) / 2;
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
    return next - 1 + (line - from) / (to - from);
  }

  shotAt(position: number): Shot {
    const index = Math.min(Math.floor(position), this.sections.length - 2);
    const [from, to] = [this.sections[index]!.shot, this.sections[index + 1]!.shot];
    const t = travel(position - index);
    const far = Math.min(1, (Math.abs(to.lon - from.lon) + Math.abs(to.lat - from.lat)) / 110);
    const pullBack = Math.sin(t * Math.PI) * far * 5 * Math.min(from.closeness, to.closeness);
    return {
      lat: mix(from.lat, to.lat, t),
      lon: mix(from.lon, to.lon, t),
      tilt: mix(from.tilt, to.tilt, t),
      frame: mix(from.frame, to.frame, t) + pullBack,
      lift: mix(from.lift, to.lift, t),
      closeness: mix(from.closeness, to.closeness, t),
      follow: mix(from.follow, to.follow, t),
    };
  }
}

/** Matches the media query in Home.astro. */
const isWide = (width: number, height: number) => width >= 900 && width > height;

/** Text sits on the left of a wide screen and scrolls over the lower part of a narrow one. */
export const clearingFor = (width: number, height: number): Clearing =>
  isWide(width, height)
    ? { left: 0.42, top: 0, width: 0.58, height: 1, veil: [0.35, 0.53] }
    : { left: 0, top: 0.07, width: 1, height: 0.46, veil: [-2, -1] };
