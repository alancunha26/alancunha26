import type { Locale, Localized } from './routes';

/** Interface words. To add one, add a key with both languages here. Facts about Alan go in src/data/profile.ts. */
const dictionary = {
  home: { en: 'Home', 'pt-BR': 'Início' },
  resume: { en: 'Resume', 'pt-BR': 'Currículo' },
  resumePdf: { en: 'Resume as PDF', 'pt-BR': 'Currículo em PDF' },
  resumeLinks: { en: 'Resume links', 'pt-BR': 'Links do currículo' },
  about: { en: 'About', 'pt-BR': 'Sobre' },
  experience: { en: 'Experience', 'pt-BR': 'Experiência' },
  skills: { en: 'Skills', 'pt-BR': 'Habilidades' },
  projects: { en: 'Projects', 'pt-BR': 'Projetos' },
  education: { en: 'Education', 'pt-BR': 'Formação' },
  contact: { en: 'Contact', 'pt-BR': 'Contato' },
  email: { en: 'Email', 'pt-BR': 'E-mail' },
  /** The name of the language itself, for the language switch. */
  languageName: { en: 'English', 'pt-BR': 'Português' },
  notFound: { en: 'Page not found', 'pt-BR': 'Página não encontrada' },
  notFoundText: {
    en: 'A cat pushed this page off the desk, and there is no gravity to bring it back.',
    'pt-BR': 'Um gato derrubou esta página da mesa, e aqui não há gravidade para trazê-la de volta.',
  },
  goHome: { en: 'Go to the home page', 'pt-BR': 'Ir para a página inicial' },
} satisfies Record<string, Localized>;

export type UiKey = keyof typeof dictionary;
export type Ui = Readonly<Record<UiKey, string>>;

export const getUi = (locale: Locale) =>
  Object.fromEntries(Object.entries(dictionary).map(([key, text]) => [key, text[locale]])) as Ui;
