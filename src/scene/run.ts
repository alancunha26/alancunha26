import { clearingFor, Journey } from './journey';
import type { Cat, Coat } from './cats';
import { Stage } from './stage';

const TEXT = 'a, button, header, article, p, #atlas';
const SLOW_FRAME = 1 / 40;

const onScreen = ({ clientX, clientY }: PointerEvent) => ({
  x: (clientX / window.innerWidth) * 2 - 1,
  y: 1 - (clientY / window.innerHeight) * 2,
});

const floatHeart = (x: number, y: number) => {
  const heart = document.createElement('span');
  heart.className = 'heart';
  heart.style.left = `${x}px`;
  heart.style.top = `${y}px`;
  heart.addEventListener('animationend', () => heart.remove());
  document.body.append(heart);
};

/** Connects the scene to the page: scrolling, pointer, pause button and window size. */
export const run = async (canvas: HTMLCanvasElement, toggle: HTMLButtonElement, collect: (coat: Coat) => void) => {
  const stage = await Stage.open(canvas);
  const journey = new Journey(document.querySelectorAll<HTMLElement>('[data-shot]'));
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)');

  let playing = !calm.matches;
  let frame = 0;
  let last = 0;
  let time = 4;
  let position = 0;
  let arrival = 0;
  let spin = 0;
  let push = 0;
  let grabbed: number | null = null;
  let slowFrames = 0;
  let measured = '';

  const target = () => journey.position(window.scrollY, window.innerHeight);

  const pet = document.querySelector<HTMLButtonElement>('#pet')!;
  const sky = document.querySelector<HTMLElement>('.sky')!;
  const masthead = document.querySelector<HTMLElement>('.masthead')!;
  let titleBottom = 0;
  const visit = (cat: Cat, x: number, y: number) => {
    collect(cat.coat);
    if (playing) {
      cat.pet();
      floatHeart(x, y);
    }
  };
  pet.addEventListener('click', () => {
    const resident = stage.resident(Math.round(position));
    if (resident) visit(resident.cat, resident.x, resident.y);
  });

  const tint = [
    'transparent',
    '#a11461a6',
    '#052c52da',
    '#811a27b3',
    '#3524559c',
    '#194760ac',
    '#14395996',
    '#75433197',
    '#5b285c9e',
    '#ec447d6b',
  ];
  let active = -1;
  const framePage = () => {
    const chapter = Math.round(position);
    if (chapter !== active) {
      active = chapter;
      sky.style.setProperty('--sky-color', tint[chapter] ?? 'transparent');
    }
    const inView = Math.abs(position - chapter) < 0.15 && Math.abs(spin) < 12 && !document.hidden;
    const resident = active < 4 && inView && journey.atStop(chapter) ? stage.resident(chapter) : undefined;
    const narrow = innerWidth < 900 || innerWidth <= innerHeight;
    pet.hidden = !resident;
    if (resident) {
      const offset = Math.min(innerWidth, innerHeight) * (active ? 0.07 : 0.095);
      pet.style.left = Math.min(innerWidth - 105, resident.x + offset) + 'px';
      const top = narrow && !active ? titleBottom - scrollY + 8 : 72;
      pet.style.top = Math.max(top, resident.y - offset * (narrow ? 1.9 : 1.4)) + 'px';
    }
  };

  const draw = (step: number) => {
    const shot = journey.shotAt(playing ? position : Math.round(position));
    const entrance = (1 - arrival) ** 3;
    stage.draw({ ...shot, lon: shot.lon - spin - entrance * 24, lift: shot.lift + entrance * 1.4 }, time, step);
    framePage();
  };

  const tick = (now: number) => {
    const gap = (now - last) / 1000;
    // A media query can resume playback after the browser has timestamped the current frame.
    const step = Math.max(0, Math.min(gap, 0.05));
    last = now;
    time += step;
    arrival = Math.min(1, arrival + step / 1.6);
    const next = target();
    const distance = next - position;
    if (Math.abs(distance) > 1.1) {
      position = next;
      spin = push = 0;
    } else {
      position += distance * (1 - Math.exp(-step * 10));
    }
    if (next > 0.1) arrival = 1;
    if (grabbed === null) {
      spin += push * step;
      push *= Math.exp(-step * 3);
      spin *= Math.exp(-step * 1.1);
    }
    draw(step);
    slowFrames = gap > SLOW_FRAME && gap < 0.5 ? slowFrames + 1 : Math.max(0, slowFrames - 0.5);
    if (slowFrames > 20) {
      stage.simplify(window.devicePixelRatio);
      slowFrames = 0;
    }
    frame = requestAnimationFrame(tick);
  };

  /** With motion off, the picture only changes when the page moves to another section. */
  const still = (resized = false) => {
    const next = Math.round(target());
    if (!resized && next === position && arrival === 1) return;
    position = next;
    spin = 0;
    arrival = 1;
    draw(1);
  };

  const start = () => {
    cancelAnimationFrame(frame);
    if (document.hidden || toggle.hidden) return;
    if (!playing) return still();
    last = performance.now();
    frame = requestAnimationFrame(tick);
  };

  const measure = () => {
    const { clientWidth, clientHeight } = canvas;
    const size = `${clientWidth} ${clientHeight} ${window.devicePixelRatio}`;
    const resized = size !== measured;
    if (resized) {
      stage.clear(clearingFor(clientWidth, clientHeight));
      stage.resize(clientWidth, clientHeight, window.devicePixelRatio);
      measured = size;
    }
    journey.measure();
    titleBottom = masthead.getBoundingClientRect().bottom + scrollY;
    if (!playing && !toggle.hidden) still(resized);
  };

  const setPlaying = (value: boolean) => {
    playing = value;
    toggle.setAttribute('aria-pressed', String(!value));
    toggle.title = (value ? toggle.dataset.pause : toggle.dataset.play)!;
    document.documentElement.toggleAttribute('data-playing', value);
    if (!value) {
      document.querySelectorAll('.heart').forEach((heart) => heart.remove());
      push = 0;
    }
    start();
  };

  const isBackdrop = (event: PointerEvent) => !(event.target instanceof Element && event.target.closest(TEXT));

  measure();
  position = playing ? target() : Math.round(target());
  if (position > 0.5 || !playing) arrival = 1;
  draw(1);
  toggle.hidden = false;
  document.documentElement.dataset.scene = 'ready';
  setPlaying(playing);

  canvas.addEventListener('webglcontextlost', () => {
    cancelAnimationFrame(frame);
    toggle.hidden = pet.hidden = true;
    delete document.documentElement.dataset.scene;
    document.documentElement.removeAttribute('data-playing');
  });
  canvas.addEventListener('webglcontextrestored', () => {
    toggle.hidden = false;
    document.documentElement.dataset.scene = 'ready';
    position = playing ? target() : Math.round(target());
    draw(1);
    setPlaying(playing);
  });

  new ResizeObserver(measure).observe(document.body);
  window.addEventListener('resize', measure);
  document.addEventListener('visibilitychange', start);
  calm.addEventListener('change', () => setPlaying(!calm.matches));
  toggle.addEventListener('click', () => setPlaying(!playing));
  window.addEventListener(
    'scroll',
    () => {
      if (!playing && !toggle.hidden) {
        still();
        framePage();
      }
    },
    { passive: true },
  );

  window.addEventListener('pointermove', (event) => {
    if (grabbed !== null) {
      const moved = ((event.clientX - grabbed) / window.innerWidth) * 130;
      grabbed = event.clientX;
      spin += moved;
      push = moved * 40;
      if (!playing) draw(0);
      return;
    }
    if (event.pointerType !== 'mouse' || toggle.hidden) return;
    stage.pointer = onScreen(event);
    const cat = isBackdrop(event) && stage.catAt(stage.pointer);
    document.body.style.cursor = cat ? 'pointer' : '';
  });
  document.documentElement.addEventListener('pointerleave', () => (stage.pointer = null));

  window.addEventListener('pointerdown', (event) => {
    if (event.button !== 0 || toggle.hidden || !isBackdrop(event)) return;
    const cat = stage.catAt(onScreen(event));
    if (cat) {
      visit(cat, event.clientX, event.clientY);
      return;
    }
    if (event.pointerType === 'mouse') event.preventDefault();
    grabbed = event.clientX;
    push = 0;
  });
  for (const end of ['pointerup', 'pointercancel'] as const) window.addEventListener(end, () => (grabbed = null));
};
