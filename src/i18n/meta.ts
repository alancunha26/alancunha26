import { getProfile } from '../data/profile';
import type { Locale, Localized, PageId } from './routes';

export interface Meta {
  title: string;
  description: string;
}

/** The title and description of a page, for search results and link previews. */
export function getMeta(page: PageId, locale: Locale): Meta {
  const { name, title, location } = getProfile(locale).person;
  const job = title.toLowerCase();

  const meta: Record<PageId, Localized<Meta>> = {
    home: {
      en: {
        title: `${name} | ${title}`,
        description: `Portfolio of ${name}, ${job} in ${location}. Projects, work experience and contact.`,
      },
      'pt-BR': {
        title: `${name} | ${title}`,
        description: `Portfólio de ${name}, ${job} em ${location}. Projetos, experiência profissional e contato.`,
      },
    },
    resume: {
      en: {
        title: `${name} resume | ${title}`,
        description: `Resume of ${name}, ${job} in ${location}. Work experience, skills, projects and education.`,
      },
      'pt-BR': {
        title: `Currículo de ${name} | ${title}`,
        description: `Currículo de ${name}, ${job} em ${location}. Experiência profissional, habilidades, projetos e formação.`,
      },
    },
  };
  return meta[page][locale];
}
