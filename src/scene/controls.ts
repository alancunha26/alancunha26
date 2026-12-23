export const modes = [
  'home',
  'sloparty',
  'dotfiles',
  'importers',
  'stop-0',
  'stop-1',
  'stop-2',
  'stop-3',
  'stop-4',
  'contact',
] as const;
export const space = (index: number) => index >= 4 && index <= 8;
export const area = (index: number) =>
  space(index) ? 'space' : index === 0 ? 'home' : index === 9 ? 'picnic' : 'arcade';

const resolve = (hash: string) => {
  if (hash === '#projects') return 1;
  if (hash === '#experience') return 4;
  return Math.max(
    0,
    modes.findIndex((id) => id === hash.slice(1)),
  );
};

const worldColors = ['#c7a7ff', '#73f1dd', '#76caff', '#ffcb74', '#ff9aba'];
const skyColors = ['transparent', '#a114619e', '#052c52ca', '#6a1a29b9'];

export function controller(move: (from: number, to: number) => void) {
  const root = document.documentElement;
  const layers = document.querySelectorAll<HTMLElement>('main>section');
  const shots = document.querySelectorAll<HTMLElement>('[data-shot]');
  const choices = document.querySelectorAll<HTMLAnchorElement>('[data-choice]');
  const lang = document.querySelector<HTMLAnchorElement>('.language')!;
  const language = lang.getAttribute('href')!;
  const live = document.querySelector<HTMLElement>('.announce')!;
  const sky = document.querySelector<HTMLElement>('.sky')!;
  let current = resolve(location.hash);
  for (const [i, el] of document.querySelectorAll<HTMLElement>('.route a').entries())
    el.style.setProperty('--world', worldColors[i]!);

  const display = () => {
    const name = modes[current]!;
    root.dataset.area = area(current);
    sky.style.setProperty('--sky-color', skyColors[current] ?? 'transparent');
    root.style.setProperty('--dot', worldColors[current - 4] ?? '#c4adff');
    root.classList.remove('crt');
    document.querySelector('[data-toy=dotfiles]')!.setAttribute('aria-pressed', 'false');
    document.getElementById('score')!.hidden = true;
    document.getElementById('notice')!.hidden = true;
    document.querySelectorAll('.spark,.heart').forEach((el) => el.remove());
    for (const el of layers) el.classList.toggle('active', el.dataset.area === area(current));
    for (const el of shots) el.classList.toggle('active', el.dataset.shot === name);
    for (const el of choices) {
      if (el.dataset.choice === name) el.setAttribute('aria-current', 'location');
      else el.removeAttribute('aria-current');
    }
    lang.setAttribute('href', language + (current ? '#' + name : ''));
    live.textContent =
      document.querySelector<HTMLElement>('[data-shot].active h2')?.textContent ??
      document.querySelector('h1 span')!.textContent;
  };
  const navigate = (index: number, push = true) => {
    if (index === current) return;
    const before = current;
    current = index;
    if (push) history.pushState(null, '', index ? '#' + modes[index] : '#top');
    document.querySelectorAll<HTMLElement>(':popover-open').forEach((el) => el.hidePopover());
    display();
    move(before, index);
  };
  const step = (dir: number, loop = false) => {
    if (!current || current === 9) {
      navigate(dir > 0 ? 1 : 4);
      return;
    }
    const start = space(current) ? 4 : 1;
    const end = space(current) ? 8 : 3;
    const next = current + dir;
    navigate(next > end ? (loop ? start : 0) : next < start ? (loop ? end : 0) : next);
  };
  const blocked = () => !root.dataset.scene || document.querySelector(':popover-open');
  document.getElementById('prev')!.onclick = () => step(-1, true);
  document.getElementById('next')!.onclick = () => step(1, true);
  document.addEventListener('click', (event) => {
    if (
      !root.dataset.scene ||
      !(event.target instanceof Element) ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.altKey ||
      event.shiftKey
    )
      return;
    const a = event.target.closest<HTMLAnchorElement>('a[href^="#"]');
    if (!a) return;
    event.preventDefault();
    navigate(resolve(a.hash));
  });
  window.addEventListener('hashchange', () => navigate(resolve(location.hash), false));
  const scrollable = (target: EventTarget | null, delta: number) => {
    if (!(target instanceof Element)) return false;
    const letter = target.closest('.letter');
    return (
      letter && (delta < 0 ? letter.scrollTop > 0 : letter.scrollTop + letter.clientHeight < letter.scrollHeight - 1)
    );
  };
  window.addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey || blocked() || e.repeat) return;
    if (e.key === 'Escape' || e.key === 'Home') {
      navigate(0);
      return;
    }
    if (e.key === 'End') {
      navigate(9);
      return;
    }
    const dir = ['ArrowRight', 'PageDown', 'ArrowDown'].includes(e.key)
      ? 1
      : ['ArrowLeft', 'PageUp', 'ArrowUp'].includes(e.key)
        ? -1
        : 0;
    if (!dir || scrollable(e.target, dir)) return;
    e.preventDefault();
    step(dir, e.key === 'ArrowRight' || e.key === 'ArrowLeft');
  });
  let last = 0,
    amount = 0,
    lock = 0;
  window.addEventListener(
    'wheel',
    (e) => {
      const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
      if (e.ctrlKey || blocked() || scrollable(e.target, delta)) return;
      const now = performance.now();
      if (now - last > 155) amount = 0;
      last = now;
      if (now < lock) return;
      amount += delta * (e.deltaMode === 0 ? 1 : 30);
      if (Math.abs(amount) < 48) return;
      step(Math.sign(amount));
      amount = 0;
      lock = now + 1050;
    },
    { passive: true },
  );
  return { current: () => current, step, display };
}

export const sounds = () => {
  const button = document.querySelector<HTMLButtonElement>('#audio')!;
  let audio: AudioContext | undefined;
  let enabled = false;
  const play = (notes: number[], duration = 0.14) => {
    if (!enabled || !audio) return;
    const ctx = audio;
    notes.forEach((hz, i) => {
      const note = ctx.createOscillator(),
        gain = ctx.createGain(),
        at = ctx.currentTime + 0.092 * i;
      note.type = 'triangle';
      note.frequency.value = hz;
      gain.gain.setValueAtTime(0, at);
      gain.gain.linearRampToValueAtTime(0.076, at + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, at + duration);
      note.connect(gain).connect(ctx.destination);
      note.start(at);
      note.stop(at + duration);
    });
  };
  if (window.AudioContext) button.hidden = false;
  button.onclick = () => {
    audio ??= new AudioContext();
    enabled = !enabled;
    button.setAttribute('aria-pressed', String(enabled));
    if (enabled) {
      void audio.resume();
      play([392, 494, 660]);
    } else void audio.suspend();
  };
  return play;
};
