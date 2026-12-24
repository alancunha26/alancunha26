import { planets, scenes, type Itinerary, type SceneName } from '../data/models';
import type { Coat } from './cats';

export interface Destination {
  id: string;
  area: 'home' | 'arcade' | 'space' | 'picnic';
  position: number;
  shot: string;
  scene?: SceneName;
  cat?: Coat | undefined;
  dot?: string;
}

// Old bookmarks used stop numbers. Keep their meaning even after a reorder.
const originalStops = ['fullstack-labs', 'simples-dental', 'exon-sistemas', 'organizze', 'drift-web'];

export function navigation(itinerary: Itinerary) {
  const home: Destination = { id: 'home', area: 'home', position: 0, shot: 'home', cat: 'seal' };
  const picnic: Destination = { id: 'contact', area: 'picnic', position: 0, shot: 'contact' };
  const arcade = itinerary.projects.map<Destination>(({ id, model: scene }, position) => {
    const style = scenes[scene];
    return { id, scene, area: 'arcade', position, shot: style.shot, cat: 'cat' in style ? style.cat : undefined };
  });
  const space = itinerary.companies.map<Destination>(({ id, model }, position) => ({
    id: 'job-' + id,
    area: 'space',
    position,
    shot: 'orbit',
    dot: planets[model].colors[1],
  }));
  const stops = [home, ...arcade, picnic, ...space];
  const byId = new Map(stops.map((stop) => [stop.id, stop]));
  byId.set('projects', arcade[0]!);
  byId.set('experience', space[0]!);
  originalStops.forEach((id, i) => byId.set('stop-' + i, byId.get('job-' + id) ?? space[0]!));
  function next(current: Destination, dir: number) {
    // Only forward navigation wraps. Scrolling up at home stays there.
    return stops[stops.indexOf(current) + dir] ?? home;
  }
  return { home, end: stops.at(-1)!, resolve: (hash: string) => byId.get(hash.slice(1)) ?? home, next };
}
