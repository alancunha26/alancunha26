import { scenes, type Itinerary } from '../data/models';
import { navigation, type Destination } from './navigation';

// Measure before and after the layout change. The hidden buttons leave over their
// previous positions while the controls that stay in the header slide into place.
function changeButtons(buttons: HTMLElement[], change: () => void) {
  const before = buttons.map((button) => {
    // offsetLeft/Top describe the layout before transforms. Preserve the in-flight
    // transform separately so an interrupted entrance never jumps to full size.
    const { opacity, transform } = getComputedStyle(button);
    return {
      x: button.offsetLeft,
      y: button.offsetTop,
      width: button.offsetWidth,
      opacity: Number(opacity),
      transform,
    };
  });
  for (const button of buttons) {
    for (const animation of button.getAnimations()) if (animation.id === 'header') animation.cancel();
  }
  change();
  const after = buttons.map((button) => ({ x: button.offsetLeft, width: button.offsetWidth }));
  buttons.forEach((button, i) => {
    const old = before[i]!;
    const now = after[i]!;
    if (!now.width && old.width && old.opacity > 0) {
      const fixed = {
        position: 'fixed',
        display: 'flex',
        pointerEvents: 'none',
        left: old.x + 'px',
        top: old.y + 'px',
        width: old.width + 'px',
      };
      button.animate(
        [
          { ...fixed, opacity: old.opacity, transform: old.transform },
          { ...fixed, opacity: 0, transform: 'translateY(-14px) scale(.78)' },
        ],
        { id: 'header', duration: 160, easing: 'ease-in' },
      );
    } else if (now.width && (!old.width || old.x !== now.x || old.opacity < 1 || old.transform !== 'none')) {
      const enter = !old.width;
      const previous = old.transform === 'none' ? '' : old.transform;
      button.animate(
        [
          {
            opacity: enter ? 0 : old.opacity,
            transform: enter ? 'translateY(-14px) scale(.78)' : `translateX(${old.x - now.x}px) ${previous}`,
          },
          { opacity: 1, transform: 'none' },
        ],
        {
          id: 'header',
          delay: enter ? 130 : 0,
          duration: 320,
          fill: 'backwards',
          easing: 'cubic-bezier(.22,.85,.26,1.16)',
        },
      );
    }
  });
}

export function controller(itinerary: Itinerary, move: (from: Destination, to: Destination) => void) {
  const { home, end, resolve, next } = navigation(itinerary);
  const root = document.documentElement;
  const layers = document.querySelectorAll<HTMLElement>('main>section');
  const shots = document.querySelectorAll<HTMLElement>('[data-shot]');
  const choices = document.querySelectorAll<HTMLAnchorElement>('[data-choice]');
  const lang = document.querySelector<HTMLAnchorElement>('.language')!;
  const buttons = Array.from(document.querySelectorAll<HTMLElement>('#controls .hud'));
  const live = document.querySelector<HTMLElement>('.announce')!;
  const sky = document.querySelector<HTMLElement>('.sky')!;
  let current = resolve(location.hash);

  const tracks = Array.from(document.querySelectorAll<HTMLElement>('[data-window]'), (track) => ({
    area: track.closest('section')!.dataset.area,
    size: Number(track.dataset.window),
    links: Array.from(track.querySelectorAll<HTMLAnchorElement>('[data-choice]')),
    start: 0,
  }));

  const announce = () => {
    live.textContent =
      document.querySelector<HTMLElement>('[data-shot].active h2')?.textContent ??
      document.querySelector('h1 span')!.textContent;
  };

  const display = () => {
    const { id: name, area, position, scene, dot } = current;
    if (root.dataset.area !== area && root.hasAttribute('data-playing')) {
      changeButtons(buttons, () => (root.dataset.area = area));
    } else root.dataset.area = area;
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
    lang.hash = current === home ? '' : name;
    announce();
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
  const step = (dir: number) => navigate(next(current, dir));
  const blocked = () => !root.dataset.scene || document.querySelector(':popover-open');
  document.getElementById('prev')!.onclick = () => step(-1);
  document.getElementById('next')!.onclick = () => step(1);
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
  // History jumps across language paths can change the fragment without a hashchange event.
  const restore = () => navigate(resolve(location.hash), false);
  window.addEventListener('popstate', restore);
  window.addEventListener('hashchange', restore);
  document.addEventListener('dragstart', (event) => event.preventDefault());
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
      navigate(end);
      return;
    }
    const dir = ['ArrowRight', 'PageDown', 'ArrowDown'].includes(e.key)
      ? 1
      : ['ArrowLeft', 'PageUp', 'ArrowUp'].includes(e.key)
        ? -1
        : 0;
    if (!dir || (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft' && scrollable(e.target, dir))) return;
    e.preventDefault();
    step(dir);
  });
  // Treat one trackpad gesture, including its inertial tail, as a single step.
  let last = -Infinity;
  let previousSpeed = 0;
  let amount = 0;
  let consumed = false;
  window.addEventListener(
    'wheel',
    (e) => {
      if (e.ctrlKey || blocked() || !e.deltaY || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      const delta = e.deltaY * (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? innerHeight : 1);
      const gap = e.timeStamp - last;
      const speed = Math.abs(delta);
      // A stalled frame can split a decaying tail. A fresh swipe can also
      // accelerate sharply before the previous one has come to a stop.
      const tail = consumed && gap < 320 && speed < 36 && speed <= previousSpeed + 2;
      const restart = consumed && previousSpeed < 24 && speed >= 36 && speed > previousSpeed * 2.5;
      if ((gap > 150 && !tail) || restart || (delta * amount < 0 && speed >= 8)) {
        amount = 0;
        consumed = false;
      }
      last = e.timeStamp;
      previousSpeed = speed;
      if (scrollable(e.target, delta)) consumed = true;
      if (consumed) return;
      amount += delta;
      if (Math.abs(amount) < 36) return;
      consumed = true;
      step(Math.sign(amount));
    },
    { passive: true },
  );
  return { current: () => current, step, display, announce };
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
