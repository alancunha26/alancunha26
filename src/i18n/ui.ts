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
  felis: {
    en: 'Another lost cat: Felis, a constellation from 1799 that astronomers later dropped. The stars here are real. The lines are a guess.',
    'pt-BR':
      'Outro gato perdido: Felis, uma constelação de 1799 que os astrônomos depois abandonaram. As estrelas aqui são reais. As linhas são um chute.',
  },
  readResume: { en: 'Read my resume', 'pt-BR': 'Ver meu currículo' },
  emailMe: { en: 'Email me', 'pt-BR': 'Enviar e-mail' },
  explore: { en: 'Explore', 'pt-BR': 'Explorar' },
  backToTop: { en: 'Back to the observatory', 'pt-BR': 'Voltar ao observatório' },
  planetHint: {
    en: 'Drag the planet to spin it. The four cats are mine, and they like to be petted.',
    'pt-BR': 'Arraste o planeta para girar. Os quatro gatos são meus e gostam de carinho.',
  },
  sceneDescription: {
    en: 'Illustration: a small planet at night, with an observatory, a city, a tram and four cats.',
    'pt-BR': 'Ilustração: um pequeno planeta à noite, com um observatório, uma cidade, um bonde e quatro gatos.',
  },
  stop: { en: 'Stop', 'pt-BR': 'Parada' },
  sayHi: { en: 'Say hi', 'pt-BR': 'Manda um oi' },
  sayHiText: { en: 'Write to me in English or Portuguese.', 'pt-BR': 'Pode escrever em português ou inglês.' },
  siameseFact: {
    en: 'Siamese fur only makes its dark pigment where the skin is cooler. That is why their ears, paws and tails are dark.',
    'pt-BR':
      'O pelo dos siameses só produz pigmento escuro onde a pele é mais fria. Por isso as orelhas, as patas e o rabo são escuros.',
  },
  pause: { en: 'Pause animation', 'pt-BR': 'Pausar animação' },
  play: { en: 'Play animation', 'pt-BR': 'Reproduzir animação' },
  goHome: { en: 'Go to the home page', 'pt-BR': 'Ir para a página inicial' },
} satisfies Record<string, Localized>;

export type UiKey = keyof typeof dictionary;
export type Ui = Readonly<Record<UiKey, string>>;

export const getUi = (locale: Locale) =>
  Object.fromEntries(Object.entries(dictionary).map(([key, text]) => [key, text[locale]])) as Ui;
