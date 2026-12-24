// astro.config.mjs and scripts/resume-pdf.mjs also import this file through Node, so its imports need the .ts extension.
export const locales = ['en', 'pt-BR'] as const;
export type Locale = (typeof locales)[number];

/** One fact in every language. A missing language is a type error. */
export type Localized<T = string> = Readonly<Record<Locale, T>>;

export const defaultLocale: Locale = 'en';

export const site = 'https://alancunha.com';

export const paths = {
  home: { en: '/', 'pt-BR': '/pt-br' },
  resume: { en: '/resume', 'pt-BR': '/pt-br/resume' },
} as const satisfies Record<string, Localized>;

/** The pages that exist in every language. */
export type PageId = keyof typeof paths;

export const resumePdf: Localized = { en: '/alan-cunha-resume.pdf', 'pt-BR': '/alan-cunha-resume-pt-br.pdf' };

/** The picture that chat apps and social sites show next to a link. */
export const previewImage: Localized = { en: '/og.png', 'pt-BR': '/og-pt-br.png' };

export const absolute = (path: string) => new URL(path, site).href;

/** The hreflang links of a page: one for each language, then x-default. */
export const alternates = (page: PageId) => [
  ...locales.map((locale) => ({ lang: locale as string, url: absolute(paths[page][locale]) })),
  { lang: 'x-default', url: absolute(paths[page][defaultLocale]) },
];

export const otherLocale = (locale: Locale): Locale => (locale === 'en' ? 'pt-BR' : 'en');
