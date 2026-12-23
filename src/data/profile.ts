import { site, type Locale, type Localized } from '../i18n/routes';

/** `YYYY` when only the year is known, otherwise `YYYY-MM`. */
export type YearMonth = `${number}` | `${number}-${number}`;

export interface Person {
  name: string;
  title: string;
  location: string;
  region: string;
  country: string;
  intro: string;
  email: string;
  site: string;
  github: string;
  linkedin: string;
}

export interface Project {
  id: 'sloparty' | 'dotfiles' | 'importers';
  name: string;
  summary: string;
  detail: string;
  stack: readonly string[];
  link?: { label: string; href: string };
}

export interface Role {
  company: string;
  /** What the company does, for readers who do not know it. */
  about: string;
  title: string;
  start: YearMonth;
  end: YearMonth | 'present';
  /** "Jul 2022 to Feb 2025". The same text in parts is in `from`, `joiner` and `to`. */
  period: string;
  from: string;
  joiner: string;
  to: string;
  highlights: string[];
}

export interface Education {
  school: string;
  degree: string;
  year: string;
}

export interface Profile {
  person: Person;
  projects: Project[];
  roles: Role[];
  education: Education;
  /** Skill names by group name, in display order. */
  skills: Record<string, string[]>;
}

/** A plain string is a name that is the same in every language, such as a product. */
type Name = string | Localized;

const inLocale = (name: Name, locale: Locale) => (typeof name === 'string' ? name : name[locale]);

const person = {
  name: 'Alan Cunha',
  title: { en: 'Senior software engineer', 'pt-BR': 'Engenheiro de software sênior' },
  region: 'Santa Catarina',
  country: { en: 'Brazil', 'pt-BR': 'Brasil' },
  intro: {
    en: "I have built web and mobile apps for a living since 2018. After hours it's multiplayer games and tools.",
    'pt-BR':
      'Trabalho com desenvolvimento web e mobile desde 2018. Nas horas vagas, crio jogos multiplayer e ferramentas.',
  },
  email: 'alan@alancunha.com',
  github: 'https://github.com/alancunha26',
  linkedin: 'https://www.linkedin.com/in/alancunha26/',
} as const;

interface ProjectSource extends Pick<Project, 'id' | 'stack'> {
  name: Name;
  summary: Localized;
  detail: Localized;
  link?: { label: Localized; href: string };
}

const projects: ProjectSource[] = [
  {
    id: 'sloparty',
    name: 'Sloparty',
    summary: {
      en: 'Party games to play with friends, each on your own screen. One person opens a room and drops the link in the group chat. Everyone else joins with just a name.',
      'pt-BR':
        'Party games para jogar com os amigos, cada um na sua tela. Uma pessoa abre a sala e manda o link no grupo. Os outros entram só com um nome.',
    },
    detail: {
      en: 'The server decides what each player may see, so secrets never reach the wrong browser. When I ship a new version, live rooms move to the new server and players get their seats back.',
      'pt-BR':
        'O servidor decide o que cada jogador pode ver, então nenhum segredo chega ao navegador errado. Quando publico uma versão nova, as salas abertas passam para o servidor novo e cada jogador volta ao seu lugar.',
    },
    stack: ['TypeScript', 'React', 'TanStack Start', 'WebSockets', 'Postgres', 'Redis'],
    link: { label: { en: 'Play at sloparty.com', 'pt-BR': 'Jogar em sloparty.com' }, href: 'https://sloparty.com' },
  },
  {
    id: 'dotfiles',
    name: 'Dotfiles',
    summary: {
      en: 'My Arch Linux desktop in one repo: Hyprland, Neovim and Tokyo Night everywhere. One script sets up a fresh machine and keeps it in sync.',
      'pt-BR':
        'Meu desktop Arch Linux em um só repositório: Hyprland, Neovim e Tokyo Night em tudo. Um script configura uma máquina nova e a mantém sincronizada.',
    },
    detail: {
      en: 'The repo also holds a Tokyo Night editor theme with animated pixel cats on rooftops, drawn by a Python script.',
      'pt-BR':
        'O repositório também tem um tema de editor Tokyo Night com gatos animados em pixel art nos telhados, desenhados por um script em Python.',
    },
    stack: ['Bash', 'Lua', 'Python', 'Hyprland', 'Neovim'],
    link: {
      label: { en: 'Dotfiles on GitHub', 'pt-BR': 'Dotfiles no GitHub' },
      href: 'https://github.com/alancunha26/Dotfiles',
    },
  },
  {
    id: 'importers',
    name: { en: 'Rulebook importers', 'pt-BR': 'Importadores de livros de RPG' },
    summary: {
      en: 'Command-line tools for game masters. They turn the tabletop rulebooks you own into Markdown notes that link to each other.',
      'pt-BR':
        'Ferramentas de linha de comando para mestres de RPG. Elas transformam os livros de regras que você tem em notas Markdown com links entre si.',
    },
    detail: {
      en: 'Every spell, monster and item gets its own note, and every mention of it becomes a link. The tools ship with no game content.',
      'pt-BR':
        'Cada magia, monstro e item ganha uma nota própria, e cada menção vira um link. As ferramentas não incluem conteúdo dos jogos.',
    },
    stack: ['TypeScript', 'Node.js', 'Handlebars', 'Zod'],
  },
];

interface RoleSource extends Pick<Role, 'company' | 'start' | 'end'> {
  about: Localized;
  title: Localized;
  highlights: Localized[];
}

const organizze = {
  company: 'Organizze',
  about: { en: 'Personal finance app', 'pt-BR': 'Aplicativo de finanças pessoais' },
} as const;

const roles: RoleSource[] = [
  {
    company: 'FullStack Labs',
    about: { en: 'Software consultancy', 'pt-BR': 'Consultoria de software' },
    title: { en: 'Senior Software Engineer', 'pt-BR': 'Engenheiro de Software Sênior' },
    start: '2025',
    end: 'present',
    highlights: [],
  },
  {
    company: 'Simples Dental',
    about: { en: 'Software for dental clinics', 'pt-BR': 'Software para clínicas odontológicas' },
    title: { en: 'Senior Front-end Developer', 'pt-BR': 'Desenvolvedor Front-end Sênior' },
    start: '2022-07',
    end: '2025-02',
    highlights: [
      {
        en: 'Migrated the main application from AngularJS to Angular.',
        'pt-BR': 'Migrei a aplicação principal de AngularJS para Angular.',
      },
      {
        en: 'Built features in Angular and React on top of REST APIs.',
        'pt-BR': 'Desenvolvi funcionalidades em Angular e React integradas a APIs REST.',
      },
      {
        en: 'Designed and built promotional pages for sales campaigns.',
        'pt-BR': 'Projetei e desenvolvi páginas promocionais para campanhas de vendas.',
      },
    ],
  },
  {
    company: 'Exon Sistemas',
    about: { en: 'Warehouse management software', 'pt-BR': 'Software de gestão de armazéns' },
    title: { en: 'Senior Full-stack Developer', 'pt-BR': 'Desenvolvedor Full-stack Sênior' },
    start: '2021-10',
    end: '2022-06',
    highlights: [
      {
        en: 'Built features for Exon WMS and REST APIs for other developers to use.',
        'pt-BR': 'Desenvolvi funcionalidades para o Exon WMS e APIs REST para uso de outros desenvolvedores.',
      },
      {
        en: 'Automated releases with CircleCI and GitHub Actions.',
        'pt-BR': 'Automatizei os releases com CircleCI e GitHub Actions.',
      },
      {
        en: 'Trained and supported junior developers.',
        'pt-BR': 'Treinei e apoiei desenvolvedores juniores.',
      },
    ],
  },
  {
    ...organizze,
    title: { en: 'Full-stack Developer', 'pt-BR': 'Desenvolvedor Full-stack' },
    start: '2021-06',
    end: '2022-06',
    highlights: [
      {
        en: 'Built features in Ruby on Rails and AngularJS.',
        'pt-BR': 'Desenvolvi funcionalidades em Ruby on Rails e AngularJS.',
      },
      {
        en: 'Started the move of the iOS app to Flutter.',
        'pt-BR': 'Iniciei a migração do aplicativo iOS para Flutter.',
      },
    ],
  },
  {
    ...organizze,
    title: { en: 'iOS Lead Developer', 'pt-BR': 'Desenvolvedor iOS Líder' },
    start: '2019-02',
    end: '2021-06',
    highlights: [
      {
        en: 'Built features for the iOS app and managed it in App Store Connect.',
        'pt-BR': 'Desenvolvi funcionalidades para o aplicativo iOS e o gerenciei no App Store Connect.',
      },
      {
        en: 'Trained and led new mobile developers.',
        'pt-BR': 'Treinei e liderei novos desenvolvedores mobile.',
      },
    ],
  },
  {
    ...organizze,
    title: { en: 'Front-end Developer', 'pt-BR': 'Desenvolvedor Front-end' },
    start: '2018-06',
    end: '2019-02',
    highlights: [
      {
        en: 'Built the web app in AngularJS and helped move it to React.',
        'pt-BR': 'Desenvolvi a aplicação web em AngularJS e ajudei a migrá-la para React.',
      },
    ],
  },
  {
    company: 'Drift Web',
    about: { en: 'Web agency', 'pt-BR': 'Agência web' },
    title: { en: 'Junior Full-stack Developer', 'pt-BR': 'Desenvolvedor Full-stack Júnior' },
    start: '2018-02',
    end: '2018-06',
    highlights: [
      {
        en: 'Built WordPress sites, online stores and React Native apps.',
        'pt-BR': 'Desenvolvi sites em WordPress, lojas virtuais e aplicativos em React Native.',
      },
      {
        en: 'Connected them to REST and SOAP APIs.',
        'pt-BR': 'Integrei esses projetos a APIs REST e SOAP.',
      },
    ],
  },
];

const education = {
  school: 'CEDUP Abílio Paulo',
  degree: {
    en: 'Technical degree in Information Technology',
    'pt-BR': 'Curso técnico em Tecnologia da Informação',
  },
  year: '2017',
} as const;

const skills: { group: Name; names: Name[] }[] = [
  {
    group: 'Web',
    names: ['TypeScript', 'JavaScript', 'React', 'Angular', 'HTML', 'CSS'],
  },
  {
    group: { en: 'Server', 'pt-BR': 'Servidor' },
    names: ['Node.js', 'Ruby on Rails', 'PHP', 'SQL', { en: 'REST APIs', 'pt-BR': 'APIs REST' }],
  },
  { group: 'Mobile', names: ['React Native', 'iOS', 'Xcode'] },
  {
    group: { en: 'Tools', 'pt-BR': 'Ferramentas' },
    names: ['Git', 'GitHub Actions', 'CircleCI', 'Linux'],
  },
];

const present: Localized = { en: 'now', 'pt-BR': 'hoje' };
const until: Localized<{ date: string; present: string }> = {
  en: { date: 'to', present: 'to' },
  'pt-BR': { date: 'a', present: 'até' },
};

const formatPoint = (point: YearMonth, locale: Locale) =>
  point.includes('-')
    ? new Date(`${point}-01`).toLocaleDateString(locale, { month: 'short', year: 'numeric', timeZone: 'UTC' })
    : point;

function formatPeriod({ start, end }: RoleSource, locale: Locale) {
  const from = formatPoint(start, locale);
  const joiner = until[locale][end === 'present' ? 'present' : 'date'];
  const to = end === 'present' ? present[locale] : formatPoint(end, locale);
  return { from, joiner, to, period: `${from} ${joiner} ${to}` };
}

/** Consecutive roles at one employer share a resume entry and a tram stop. */
export function groupRoles(roles: readonly Role[]) {
  const companies: { company: string; about: string; roles: Role[] }[] = [];
  for (const role of roles) {
    const previous = companies.at(-1);
    if (previous?.company === role.company) previous.roles.push(role);
    else companies.push({ company: role.company, about: role.about, roles: [role] });
  }
  return companies;
}

/** Every fact about Alan, in one language. */
export function getProfile(locale: Locale): Profile {
  const country = person.country[locale];
  return {
    person: {
      ...person,
      title: person.title[locale],
      country,
      location: `${person.region}, ${country}`,
      intro: person.intro[locale],
      site,
    },
    projects: projects.map(({ id, name, summary, detail, stack, link }) => ({
      id,
      name: inLocale(name, locale),
      summary: summary[locale],
      detail: detail[locale],
      stack,
      ...(link && { link: { label: link.label[locale], href: link.href } }),
    })),
    roles: roles.map((role) => ({
      ...role,
      ...formatPeriod(role, locale),
      about: role.about[locale],
      title: role.title[locale],
      highlights: role.highlights.map((highlight) => highlight[locale]),
    })),
    education: { ...education, degree: education.degree[locale] },
    skills: Object.fromEntries(
      skills.map(({ group, names }) => [
        inLocale(group, locale),
        names.map((name) => inLocale(name, locale)),
      ]),
    ),
  };
}
