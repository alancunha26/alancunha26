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
  career: { en: 'Career', 'pt-BR': 'Carreira' },
  mission: { en: 'Flight log', 'pt-BR': 'Diário de bordo' },
  flight: { en: 'Career flight', 'pt-BR': 'Voo pela carreira' },
  projectSelect: { en: 'Pick a cartridge', 'pt-BR': 'Escolha um cartucho' },
  chooseWorld: { en: 'Pick a planet', 'pt-BR': 'Escolha um planeta' },
  more: { en: 'How it works', 'pt-BR': 'Como funciona' },
  party: { en: 'Disco!', 'pt-BR': 'Festa!' },
  palette: { en: 'Switch theme', 'pt-BR': 'Trocar tema' },
  roll: { en: 'Roll a d20', 'pt-BR': 'Rolar um d20' },
  rollResult: { en: 'You rolled', 'pt-BR': 'Você tirou' },
  previous: { en: 'Previous', 'pt-BR': 'Anterior' },
  next: { en: 'Next', 'pt-BR': 'Próximo' },
  sound: { en: 'Sound effects', 'pt-BR': 'Efeitos sonoros' },
  explore: { en: 'Explore', 'pt-BR': 'Explorar' },
  backToTop: { en: 'Back to the observatory', 'pt-BR': 'Voltar ao observatório' },
  map: { en: 'Map', 'pt-BR': 'Mapa' },
  mapTitle: { en: 'Where to?', 'pt-BR': 'Para onde?' },
  close: { en: 'Close', 'pt-BR': 'Fechar' },
  pet: { en: 'Pet me!', 'pt-BR': 'Carinho?' },
  cats: { en: 'Find my four cats', 'pt-BR': 'Ache meus quatro gatos' },
  collect: { en: 'Pet my four cats to unlock a wallpaper. There’s one at the observatory and one at each project.', 'pt-BR': 'Faça carinho nos quatro gatos para ganhar um papel de parede. Tem um no observatório e um em cada projeto.' },
  wallpaper: { en: 'Download the wallpaper', 'pt-BR': 'Baixar papel de parede' },
  unlocked: { en: 'Wallpaper unlocked!', 'pt-BR': 'Papel de parede liberado!' },
  observatory: { en: 'Observatory', 'pt-BR': 'Observatório' },
  sceneDescription: {
    en: 'Alan in a spacesuit and a Siamese cat stand outside a hilltop observatory at night.',
    'pt-BR': 'Alan de traje espacial e um gato siamês junto ao observatório no alto de uma colina à noite.',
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
