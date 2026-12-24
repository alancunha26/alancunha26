// Each model belongs to one project or employer. The YAML controls order and copy.
export const scenes = {
  sloparty: {
    shot: 'sloparty',
    action: 'party',
    badge: 'gamepad',
    dot: '#ff88af',
    shade: '#d34476',
    sky: '#a114619e',
    cat: 'calico',
  },
  dotfiles: {
    shot: 'dotfiles',
    action: 'desk',
    badge: 'laptop',
    dot: '#72f7d3',
    shade: '#319caa',
    sky: '#052c52ca',
    cat: 'lilac',
  },
  importers: {
    shot: 'importers',
    action: 'library',
    badge: 'die',
    dot: '#d3a3ff',
    shade: '#8959d9',
    sky: '#6a1a29b9',
    cat: 'lynx',
  },
} as const;

export const planets = {
  'fullstack-labs': {
    seed: 3241,
    colors: ['#8972d8', '#c7adff', '#66549f'],
    rings: true,
    moons: 1,
    trees: false,
    lamps: true,
    goldRing: true,
  },
  'simples-dental': {
    seed: 3242,
    colors: ['#319f9d', '#98f9df', '#40769c'],
    rings: false,
    moons: 2,
    trees: true,
    lamps: false,
    goldRing: false,
  },
  'exon-sistemas': {
    seed: 3243,
    colors: ['#5180cd', '#8bddff', '#4347a0'],
    rings: true,
    moons: 0,
    trees: false,
    lamps: false,
    goldRing: false,
  },
  organizze: {
    seed: 3244,
    colors: ['#e98849', '#ffd083', '#b95e59'],
    rings: false,
    moons: 1,
    trees: false,
    lamps: true,
    goldRing: false,
  },
  'drift-web': {
    seed: 3245,
    colors: ['#ce5d97', '#ffb4cd', '#854084'],
    rings: true,
    moons: 1,
    trees: true,
    lamps: false,
    goldRing: false,
  },
} as const;

export type SceneName = keyof typeof scenes;
export type Action = (typeof scenes)[SceneName]['action'];
export type BadgeName = (typeof scenes)[SceneName]['badge'] | 'rocket' | 'map' | 'mail';
export type World = keyof typeof planets;
export type Itinerary = {
  projects: { id: string; model: SceneName }[];
  companies: { id: string; model: World }[];
};
export const numberLabel = (n: number) => String(n).padStart(2, '0');
