// Edit the YAML files next to this module. See docs/editing-atlas.md for the fields and model workflow.
import profile from './profile.yaml?raw';
import career from './career.yaml?raw';
import catalog from './projects.yaml?raw';
import { readProfile, readCareer, readProjects, type RoleSource } from './catalog';
import type { Itinerary } from './models';
import { site, type Locale, type Localized } from '../i18n/routes';

const companies = readCareer(career);
const projects = readProjects(catalog);
export const itinerary: Itinerary = {
  projects: projects.map(({ id, model }) => ({ id, model })),
  companies: companies.map(({ id, model }) => ({ id, model })),
};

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

export type Project = Omit<(typeof projects)[number], 'name' | 'summary' | 'detail' | 'link'> & {
  name: string;
  summary: string;
  detail: string;
  link?: { label: string; href: string };
};

export type Company = Omit<(typeof companies)[number], 'about' | 'roles'> & {
  about: string;
  roles: Role[];
};

export interface Role {
  title: string;
  start: string;
  end: string;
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
  companies: Company[];
  education: Education;
  /** Skill names by group name, in display order. */
  skills: Record<string, string[]>;
}

/** A plain string is a name that is the same in every language, such as a product. */
type Name = string | Localized;

const inLocale = (name: Name, locale: Locale) => (typeof name === 'string' ? name : name[locale]);

const { person, education, skills } = readProfile(profile);

const present: Localized = { en: 'now', 'pt-BR': 'hoje' };
const until: Localized<{ date: string; present: string }> = {
  en: { date: 'to', present: 'to' },
  'pt-BR': { date: 'a', present: 'até' },
};

const formatPoint = (point: string, locale: Locale) =>
  point.includes('-')
    ? new Date(`${point}-01`).toLocaleDateString(locale, { month: 'short', year: 'numeric', timeZone: 'UTC' })
    : point;

function formatPeriod({ start, end }: RoleSource, locale: Locale) {
  const from = formatPoint(start, locale);
  const joiner = until[locale][end === 'present' ? 'present' : 'date'];
  const to = end === 'present' ? present[locale] : formatPoint(end, locale);
  return { from, joiner, to, period: `${from} ${joiner} ${to}` };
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
    projects: projects.map(({ name, summary, detail, link, ...project }) => ({
      ...project,
      name: inLocale(name, locale),
      summary: summary[locale],
      detail: detail[locale],
      ...(link && { link: { label: link.label[locale], href: link.href } }),
    })),
    companies: companies.map(({ about, roles, ...company }) => ({
      ...company,
      about: about[locale],
      roles: roles.map((role) => ({
        ...role,
        ...formatPeriod(role, locale),
        title: role.title[locale],
        highlights: role.highlights.map((highlight) => highlight[locale]),
      })),
    })),
    education: { ...education, degree: education.degree[locale] },
    skills: Object.fromEntries(
      skills.map(({ group, names }) => [inLocale(group, locale), names.map((name) => inLocale(name, locale))]),
    ),
  };
}
