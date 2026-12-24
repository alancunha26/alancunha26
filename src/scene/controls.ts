import { scenes, type Itinerary } from '../data/models';
import { navigation, type Destination } from './navigation';

export function controller(itinerary: Itinerary, move: (from: Destination, to: Destination) => void) {
  const { home, picnic, resolve, next } = navigation(itinerary);
  const root = document.documentElement;
  const layers = document.querySelectorAll<HTMLElement>('main>section');
  const shots = document.querySelectorAll<HTMLElement>('[data-shot]');
  const choices = document.querySelectorAll<HTMLAnchorElement>('[data-choice]');
  const lang = document.querySelector<HTMLAnchorElement>('.language')!;
  const language = lang.getAttribute('href')!;
  const live = document.querySelector<HTMLElement>('.announce')!;
  const sky = document.querySelector<HTMLElement>('.sky')!;
  let current = resolve(location.hash);

  const tracks = Array.from(document.querySelectorAll<HTMLElement>('[data-window]'), (track) => ({
    area: track.closest('section')!.dataset.area,
    size: Number(track.dataset.window),
    links: Array.from(track.querySelectorAll<HTMLAnchorElement>('[data-choice]')),
    start: 0,
  }));

  const display = () => {
    const { id: name, area, position, scene, dot } = current;
    root.dataset.area = area;
    sky.style.setProperty('--sky-color', scene ? scenes[scene].sky : 'transparent');
    root.style.setProperty('--dot', dot ?? '#c4adff');
    root.classList.remove('crt');
    document.querySelectorAll('[data-toy][aria-pressed]').forEach((el) => el.setAttribute('aria-pressed', 'false'));
    for (const track of tracks) {
      if (area !== track.area) continue;
      const { size, links } = track;
      const start = Math.max(0, Math.min(links.length - size, position - Math.floor(size / 2)));
      const shift = Math.sign(start - track.start);
      track.start = start;
      links.forEach((a, i) => {
        const slot = i - start;
        a.hidden = slot < 0 || slot >= size;
        if (a.hidden) return;
        a.dataset.slot = String(slot);
        if (shift && root.hasAttribute('data-playing')) {
          a.animate(
            [
              { transform: 'translateX(' + shift * 48 + 'px)', opacity: 0.4 },
              { transform: 'translateX(0px)', opacity: 1 },
            ],
            { duration: 320, easing: 'ease-out' },
          );
        }
      });
    }
    document.getElementById('score')!.hidden = true;
    document.getElementById('notice')!.hidden = true;
    document.querySelectorAll('.spark,.heart').forEach((el) => el.remove());
    for (const el of layers) el.classList.toggle('active', el.dataset.area === area);
    for (const el of shots) {
      const active = el.dataset.shot === name;
      el.classList.toggle('active', active);
      if (active) el.querySelector('.copy')?.scrollTo(0, 0);
    }
    for (const el of choices) {
      if (el.dataset.choice === name) el.setAttribute('aria-current', 'location');
      else el.removeAttribute('aria-current');
    }
    lang.setAttribute('href', language + (current !== home ? '#' + name : ''));
    live.textContent =
      document.querySelector<HTMLElement>('[data-shot].active h2')?.textContent ??
      document.querySelector('h1 span')!.textContent;
  };
  const navigate = (target: Destination, push = true) => {
    document.querySelectorAll<HTMLElement>(':popover-open').forEach((el) => el.hidePopover());
    if (target === current) return;
    const before = current;
    current = target;
    if (push) history.pushState(null, '', current === home ? '#top' : '#' + current.id);
    display();
    move(before, current);
  };
  const step = (dir: number, loop = false) => navigate(next(current, dir, loop));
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
    const region = target.closest('.letter,.copy.scrolls');
    return (
      region && (delta < 0 ? region.scrollTop > 0 : region.scrollTop + region.clientHeight < region.scrollHeight - 1)
    );
  };
  window.addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey || blocked() || e.repeat) return;
    if (e.key === 'Escape' || e.key === 'Home') {
      navigate(home);
      return;
    }
    if (e.key === 'End') {
      navigate(picnic);
      return;
    }
    const dir = ['ArrowRight', 'PageDown', 'ArrowDown'].includes(e.key)
      ? 1
      : ['ArrowLeft', 'PageUp', 'ArrowUp'].includes(e.key)
        ? -1
        : 0;
    if (!dir || (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft' && scrollable(e.target, dir))) return;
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
