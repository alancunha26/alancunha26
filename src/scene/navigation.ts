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
  const byId = new Map([...arcade, ...space, picnic].map((stop) => [stop.id, stop]));
  byId.set('projects', arcade[0]!);
  byId.set('experience', space[0]!);
  originalStops.forEach((id, i) => byId.set('stop-' + i, byId.get('job-' + id) ?? space[0]!));
  function next(current: Destination, dir: number, loop: boolean) {
    if (current.area === 'home' || current.area === 'picnic') return dir > 0 ? arcade[0]! : space[0]!;
    const group = current.area === 'space' ? space : arcade;
    const target = current.position + dir;
    return group[loop ? (target + group.length) % group.length : target] ?? home;
  }
  return { home, picnic, resolve: (hash: string) => byId.get(hash.slice(1)) ?? home, next };
}
