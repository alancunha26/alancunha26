import { PerspectiveCamera, Scene, Vector3, WebGLRenderer } from 'three';
import { Cat, unpackCats, type Coat } from './cats';
import catsFile from './cats.bin?url';
import { Outline, Shadow } from './ink';

export async function portraits(canvas: HTMLCanvasElement, pause: HTMLButtonElement) {
  const raw = await fetch(catsFile);
  const shapes = unpackCats(await raw.arrayBuffer());
  const renderer = new WebGLRenderer({ canvas, alpha: true });
  renderer.autoClear = false;
  renderer.setClearColor(0, 0);
  const size = 1080;
  renderer.setSize(size, size, false);
  const camera = new PerspectiveCamera(21, 1, 1, 12);
  const scene = new Scene();
  const target = new Vector3(0, 1.48, 0.14);
  const shadow = new Shadow();
  const outline = new Outline('#090819', 9);
  outline.resize(size, size);
  outline.width = 3.4;
  const cats = new Map<Coat, Cat>();
  for (const coat of ['seal', 'calico', 'lilac', 'lynx'] as const) {
    const model = new Cat(shapes, { coat, pose: 'sit', wink: coat === 'lynx' });
    model.rotation.y = -0.25;
    cats.set(coat, model);
  }
  camera.position.set(0, 1.78, 5.45);
  camera.lookAt(target);
  let cat = cats.get('seal')!;
  scene.add(cat);
  let frame = 0,
    time = 2,
    last = 0,
    visible = true;
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  let play = !calm.matches;
  function draw(now: number) {
    time += play ? Math.min(0.06, Math.max(0, (now - last) / 1000)) : 0;
    last = now;
    cat.update(time, 0.13);
    shadow.render(renderer, scene, target, 1.8);
    outline.render(renderer, scene, camera);
    if (visible && play && !document.hidden) frame = requestAnimationFrame(draw);
  }
  const start = () => {
    cancelAnimationFrame(frame);
    pause.setAttribute('aria-pressed', String(!play));
    pause.title = (play ? pause.dataset.pause : pause.dataset.play)!;
    draw(performance.now());
  };
  window.addEventListener('pointermove', (e) => {
    if (!play || !visible) return;
    cat.gaze.set((2 * e.clientX) / innerWidth - 1, 1 - (2 * e.clientY) / innerHeight);
  });
  pause.hidden = false;
  pause.addEventListener('click', () => {
    play = !play;
    start();
  });
  calm.addEventListener('change', () => {
    play = !calm.matches;
    start();
  });
  new IntersectionObserver((entries) => {
    visible = !!entries[0]?.isIntersecting;
    start();
  }).observe(canvas);
  document.addEventListener('visibilitychange', start);
  start();
  return (coat: Coat) => {
    scene.remove(cat);
    cat = cats.get(coat)!;
    scene.add(cat);
    start();
  };
}
