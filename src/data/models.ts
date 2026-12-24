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

// Surface, highlight and shadow. Adapt the site's accent to the night sky and use the highlight for text.
export const planets = {
  'fullstack-labs': {
    seed: 3241,
    colors: ['#6c64ce', '#bbaeff', '#453e90'], // fullstack.com #403fe9
    rings: true,
    moons: 1,
    trees: false,
    lamps: true,
    goldRing: true,
  },
  'simples-dental': {
    seed: 3242,
    colors: ['#478bd1', '#98d9ff', '#394c92'], // simplesdental.com #2196f3
    rings: false,
    moons: 2,
    trees: true,
    lamps: false,
    goldRing: false,
  },
  'exon-sistemas': {
    seed: 3243,
    colors: ['#9eb662', '#daed9c', '#58655e'], // exonsistemas.com.br #8dc63f
    rings: true,
    moons: 0,
    trees: false,
    lamps: false,
    goldRing: false,
  },
  organizze: {
    seed: 3244,
    colors: ['#409b65', '#93e9a2', '#305965'], // organizze.com.br #129e3f
    rings: false,
    moons: 1,
    trees: false,
    lamps: true,
    goldRing: false,
  },
  'drift-web': {
    seed: 3245,
    colors: ['#36b39a', '#8cf1dc', '#336180'], // driftweb.com.br #0bd692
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
