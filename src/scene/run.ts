import { clearingFor, Journey } from './journey';
import { Stage } from './stage';

const TEXT = 'a, button, p, h1, h2, h3, li, dt, dd';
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
export const run = async (canvas: HTMLCanvasElement, toggle: HTMLButtonElement) => {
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

  const draw = (step: number) => {
    const shot = journey.shotAt(playing ? position : Math.round(position));
    const entrance = (1 - arrival) ** 3;
    stage.draw({ ...shot, lon: shot.lon - spin - entrance * 60, lift: shot.lift + entrance * 9 }, time, step);
  };

  const tick = (now: number) => {
    const gap = (now - last) / 1000;
    const step = Math.min(gap, 0.05);
    last = now;
    time += step;
    arrival = Math.min(1, arrival + step / 1.6);
    position += (target() - position) * (1 - Math.exp(-step * 7));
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
  const still = () => {
    const next = Math.round(target());
    if (next === position && arrival === 1) return;
    position = next;
    spin = 0;
    arrival = 1;
    draw(1);
  };

  const start = () => {
    cancelAnimationFrame(frame);
    if (document.hidden) return;
    if (!playing) return still();
    last = performance.now();
    frame = requestAnimationFrame(tick);
  };

  const measure = () => {
    const { clientWidth, clientHeight } = canvas;
    const size = `${clientWidth} ${clientHeight} ${window.devicePixelRatio}`;
    if (size !== measured) {
      stage.clear(clearingFor(clientWidth, clientHeight));
      stage.resize(clientWidth, clientHeight, window.devicePixelRatio);
      measured = size;
    }
    journey.measure();
    if (!playing) draw(1);
  };

  const setPlaying = (value: boolean) => {
    playing = value;
    toggle.setAttribute('aria-pressed', String(!value));
    start();
  };

  const isBackdrop = (event: PointerEvent) => !(event.target instanceof Element && event.target.closest(TEXT));

  measure();
  position = target();
  if (position > 0.5 || !playing) arrival = 1;
  draw(1);
  setPlaying(playing);
  toggle.hidden = false;
  document.documentElement.dataset.scene = 'ready';

  new ResizeObserver(measure).observe(document.body);
  window.addEventListener('resize', measure);
  document.addEventListener('visibilitychange', start);
  calm.addEventListener('change', () => setPlaying(!calm.matches));
  toggle.addEventListener('click', () => setPlaying(!playing));
  window.addEventListener('scroll', () => {
    if (!playing) still();
  }, { passive: true });

  window.addEventListener('pointermove', (event) => {
    if (grabbed !== null) {
      const moved = ((event.clientX - grabbed) / window.innerWidth) * 130;
      grabbed = event.clientX;
      spin += moved;
      push = moved * 40;
      if (!playing) draw(0);
      return;
    }
    if (event.pointerType !== 'mouse') return;
    stage.pointer = onScreen(event);
    const cat = isBackdrop(event) && stage.catAt(stage.pointer);
    document.body.style.cursor = cat ? 'pointer' : '';
  });
  document.documentElement.addEventListener('pointerleave', () => (stage.pointer = null));

  window.addEventListener('pointerdown', (event) => {
    if (event.button !== 0 || !isBackdrop(event)) return;
    const cat = playing && stage.catAt(onScreen(event));
    if (cat) {
      cat.pet();
      floatHeart(event.clientX, event.clientY);
      return;
    }
    if (event.pointerType === 'mouse') event.preventDefault();
    grabbed = event.clientX;
    push = 0;
  });
  for (const end of ['pointerup', 'pointercancel'] as const) window.addEventListener(end, () => (grabbed = null));
};
