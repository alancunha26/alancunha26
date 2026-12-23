/** `YYYY` when only the year is known, otherwise `YYYY-MM`. */
export type YearMonth = `${number}` | `${number}-${number}`;

export interface Role {
  company: string;
  /** What the company does, for readers outside Brazil. */
  about: string;
  title: string;
  start: YearMonth;
  end: YearMonth | 'present';
  highlights: string[];
}

export interface Project {
  id: 'sloparty' | 'dotfiles' | 'importers';
  name: string;
  summary: string;
  detail: string;
  stack: string[];
  link?: { label: string; href: string };
}

export const person = {
  name: 'Alan Cunha',
  title: 'Senior software engineer',
  location: 'Santa Catarina, Brazil',
  intro: "I have built web and mobile apps for a living since 2018. After hours it's multiplayer games and tools.",
  email: 'alan@alancunha.com',
  site: 'https://alancunha.com',
  github: 'https://github.com/alancunha26',
  linkedin: 'https://www.linkedin.com/in/alancunha26/',
} as const;

export const projects: Project[] = [
  {
    id: 'sloparty',
    name: 'Sloparty',
    summary:
      'Party games to play with friends, each on your own screen. One person opens a room and drops the link in the group chat. Everyone else joins with just a name.',
    detail:
      'The server decides what each player may see, so secrets never reach the wrong browser. When I ship a new version, live rooms move to the new server and players get their seats back.',
    stack: ['TypeScript', 'React', 'TanStack Start', 'WebSockets', 'Postgres', 'Redis'],
    link: { label: 'Play at sloparty.com', href: 'https://sloparty.com' },
  },
  {
    id: 'dotfiles',
    name: 'Dotfiles',
    summary:
      'My Arch Linux desktop in one repo: Hyprland, Neovim and Tokyo Night everywhere. One script sets up a fresh machine and keeps it in sync.',
    detail: 'It also drew the cats at the bottom of this page. They live in my editor theme.',
    stack: ['Bash', 'Lua', 'Python', 'Hyprland', 'Neovim'],
    link: { label: 'Dotfiles on GitHub', href: 'https://github.com/alancunha26/Dotfiles' },
  },
  {
    id: 'importers',
    name: 'Rulebook importers',
    summary:
      'Command-line tools for game masters. They turn the tabletop rulebooks you own into Markdown notes that link to each other.',
    detail:
      'Every spell, monster and item gets its own note, and every mention of it becomes a link. The tools ship with no game content.',
    stack: ['TypeScript', 'Node.js', 'Handlebars', 'Zod'],
  },
];

export const roles: Role[] = [
  {
    company: 'FullStack Labs',
    about: 'Software consultancy',
    title: 'Senior Software Engineer',
    start: '2025',
    end: 'present',
    highlights: [],
  },
  {
    company: 'Simples Dental',
    about: 'Software for dental clinics',
    title: 'Senior Front-end Developer',
    start: '2022-07',
    end: '2025-02',
    highlights: [
      'Migrated the main application from AngularJS to Angular.',
      'Built features in Angular and React on top of REST APIs.',
      'Designed and built promotional pages for sales campaigns.',
    ],
  },
  {
    company: 'Exon Sistemas',
    about: 'Warehouse management software',
    title: 'Senior Full-stack Developer',
    start: '2021-10',
    end: '2022-06',
    highlights: [
      'Built features for Exon WMS and REST APIs for other developers to use.',
      'Automated releases with CircleCI and GitHub Actions.',
      'Trained and supported junior developers.',
    ],
  },
  {
    company: 'Organizze',
    about: 'Personal finance app',
    title: 'Full-stack Developer',
    start: '2021-06',
    end: '2022-06',
    highlights: ['Built features in Ruby on Rails and AngularJS.', 'Started the move of the iOS app to Flutter.'],
  },
  {
    company: 'Organizze',
    about: 'Personal finance app',
    title: 'iOS Lead Developer',
    start: '2019-02',
    end: '2021-06',
    highlights: [
      'Built features for the iOS app and managed it in App Store Connect.',
      'Trained and led new mobile developers.',
    ],
  },
  {
    company: 'Organizze',
    about: 'Personal finance app',
    title: 'Front-end Developer',
    start: '2018-06',
    end: '2019-02',
    highlights: ['Built the web app in AngularJS and helped move it to React.'],
  },
  {
    company: 'Drift Web',
    about: 'Web agency',
    title: 'Junior Full-stack Developer',
    start: '2018-02',
    end: '2018-06',
    highlights: ['Built WordPress sites, online stores and React Native apps.', 'Connected them to REST and SOAP APIs.'],
  },
];

export const education = {
  school: 'CEDUP Abílio Paulo',
  degree: 'Technical degree in Information Technology',
  year: '2017',
} as const;

export const skills: Record<string, string[]> = {
  Web: ['TypeScript', 'JavaScript', 'React', 'Angular', 'HTML', 'CSS'],
  Server: ['Node.js', 'Ruby on Rails', 'PHP', 'SQL', 'REST APIs'],
  Mobile: ['React Native', 'iOS', 'Xcode'],
  Tools: ['Git', 'GitHub Actions', 'CircleCI', 'Linux'],
};

const monthFormat = new Intl.DateTimeFormat('en', { month: 'short', year: 'numeric', timeZone: 'UTC' });

const formatPoint = (point: YearMonth) => (point.includes('-') ? monthFormat.format(new Date(`${point}-01`)) : point);

export const formatPeriod = ({ start, end }: Pick<Role, 'start' | 'end'>) =>
  `${formatPoint(start)} to ${end === 'present' ? 'now' : formatPoint(end)}`;
