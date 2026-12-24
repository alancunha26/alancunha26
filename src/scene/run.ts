import { clearingFor, landing, travel, wide } from './journey';
import type { Cat, Coat } from './cats';
import { Stage } from './stage';
import { controller, sounds } from './controls';
import { scenes, type Itinerary } from '../data/models';
import type { Destination } from './navigation';

const space = (stop: Destination) => stop.area === 'space';
const root = document.documentElement;
const onScreen = ({ clientX, clientY }: PointerEvent) => ({
  x: (2 * clientX) / innerWidth - 1,
  y: 1 - (2 * clientY) / innerHeight,
});
const backdrop = (e: PointerEvent) =>
  e.target instanceof Element && !e.target.closest('a,button,.letter,.manual,#atlas,header,.copy,.intro');

function confetti() {
  for (let i = 0; i < 62; i++) {
    const spark = document.createElement('i');
    spark.className = 'spark';
    spark.style.background = ['#ff7288', '#ffcf44', '#6dedd2', '#ff9fe5', '#ede1ff'][i % 5]!;
    document.body.append(spark);
    const vx = (Math.random() - 0.5) * innerWidth * 0.9,
      vy = -(0.24 + Math.random() * 0.67) * innerHeight;
    const motion = spark.animate(
      Array.from({ length: 25 }, (_, frame) => {
        const t = frame / 24;
        return {
          transform: `translate(${vx * t}px,${vy * t + t * t * 1.65 * innerHeight}px) rotate(${t * 960}deg) rotateX(${t * 1400}deg)`,
        };
      }),
      { duration: 1200 + Math.random() * 1150, delay: Math.random() * 450, fill: 'backwards' },
    );
    motion.onfinish = () => spark.remove();
  }
}

export async function run(canvas: HTMLCanvasElement, toggle: HTMLButtonElement, collect: (coat: Coat) => void) {
  const itinerary: Itinerary = JSON.parse(canvas.dataset.itinerary!);
  const stage = await Stage.open(
    canvas,
    itinerary.companies.map((c) => c.model),
  );
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const pet = document.querySelector<HTMLButtonElement>('#pet')!;
  const masthead = document.querySelector<HTMLElement>('.masthead')!;
  const score = document.getElementById('score')!;
  const play = sounds();
  let playing = !calm.matches;
  let time = 4,
    last = 0,
    frame = 0,
    spin = 0,
    slow = 0,
    titleBottom = 0;
  let from: Destination,
    progress = 1,
    duration = 1,
    arrival = playing ? 0 : 1;
  let grabbed: { x: number; y: number; id: number } | null = null;
  let actionTimer = 0;
  const route = controller(itinerary, (before, next) => {
    window.clearTimeout(actionTimer);
    progress = playing ? 0 : 1;
    from = before;
    spin = 0;
    arrival = 1;
    grabbed = null;
    const leaving = space(before),
      entering = space(next);
    duration = entering ? (leaving ? 1.7 : 1.94) : 1.23;
    play(entering ? [294, 440, 587, 880] : [392, 523], entering ? 0.45 : 0.18);
    if (playing) root.dataset.travel = entering ? (leaving ? 'flight' : 'launch') : 'spin';
    measure();
    if (!playing) draw(1);
  });
  from = route.current();
  if (from.area !== 'home') arrival = 1;

  function measure() {
    titleBottom = masthead.getBoundingClientRect().bottom;
    const copy = document.querySelector<HTMLElement>('[data-shot].active > .copy');
    const track = document.querySelector<HTMLElement>('section.active [data-window]');
    if (!copy || !track) return;

    // Only turn the text into a scroll region when it would cover the controls.
    copy.classList.remove('scrolls');
    copy.style.removeProperty('max-height');
    const top = copy.offsetTop;
    const centered = wide(innerWidth, innerHeight);
    const limit = track.offsetTop - 8;
    const room = centered
      ? 2 * Math.min(top - document.getElementById('controls')!.offsetHeight, limit - top)
      : limit - top;
    if (copy.offsetHeight > room) {
      copy.classList.add('scrolls');
      copy.style.maxHeight = Math.max(80, room) + 'px';
    }
  }
  function draw(step: number) {
    const dest = route.current();
    const home = dest.area === 'home';
    const intoSpace = space(dest),
      fromSpace = space(from);
    const t = progress;
    if (intoSpace && (fromSpace || t >= 0.22)) {
      stage.fly(
        {
          from: fromSpace ? from.position : -1,
          to: dest.position,
          progress: fromSpace ? t : (t - 0.22) / 0.78,
          turn: (spin * Math.PI) / 180,
        },
        time,
      );
    } else {
      const target = landing(intoSpace ? from.shot : dest.shot);
      const shot = intoSpace || fromSpace || t === 1 ? target : travel(landing(from.shot), target, t);
      const enter = (1 - arrival) ** 3;
      const leave = intoSpace ? (t / 0.22) ** 2 : fromSpace ? Math.pow(1 - t, 4) : 0;
      stage.draw(
        {
          ...shot,
          lon: shot.lon - spin - enter * 22,
          lift: shot.lift + enter * 1.4,
          drop: leave * 1.55,
          frame: shot.frame + leave * 6,
        },
        time,
        step,
      );
    }
    const resident =
      dest.cat && t >= 0.93 && arrival > 0.48 && Math.abs(spin) < 15 ? stage.resident(dest.cat) : undefined;
    pet.hidden = !resident;
    if (resident) {
      const small = !wide(innerWidth, innerHeight);
      const offset = Math.min(innerWidth, innerHeight) * (home ? 0.095 : 0.07);
      const min = (small || innerHeight <= 555) && home ? titleBottom + 9 : 72;
      pet.style.left = Math.min(innerWidth - 108, resident.x + offset) + 'px';
      pet.style.top = Math.max(min, resident.y - offset * (small ? 1.9 : 1.4)) + 'px';
    }
  }
  function tick(now: number) {
    const gap = (now - last) / 1000;
    const step = Math.max(0, Math.min(0.055, gap));
    last = now;
    time += step;
    arrival = Math.min(1, arrival + step / 1.35);
    if (progress < 1) {
      progress = Math.min(1, progress + step / duration);
      if (progress === 1) delete root.dataset.travel;
    }
    if (!grabbed) spin *= Math.exp(-step * 3.9);
    draw(step);
    slow = gap > 0.029 && gap < 0.45 ? slow + 1 : Math.max(0, slow - 0.5);
    if (slow > 22) {
      stage.simplify(devicePixelRatio);
      slow = 0;
    }
    frame = requestAnimationFrame(tick);
  }
  function start() {
    cancelAnimationFrame(frame);
    if (document.hidden || toggle.hidden) return;
    if (!playing) {
      progress = arrival = 1;
      spin = 0;
      delete root.dataset.travel;
      draw(1);
      return;
    }
    last = performance.now();
    frame = requestAnimationFrame(tick);
  }
  function setPlaying(value: boolean) {
    playing = value;
    toggle.setAttribute('aria-pressed', String(!value));
    toggle.title = (value ? toggle.dataset.pause : toggle.dataset.play)!;
    root.toggleAttribute('data-playing', value);
    if (!playing) {
      document.querySelectorAll('.heart,.spark').forEach((el) => el.remove());
      for (const motion of document.getAnimations()) {
        if (motion instanceof CSSTransition) motion.cancel();
      }
    }
    start();
  }
  function resize() {
    const { clientWidth: w, clientHeight: h } = canvas;
    stage.clear(clearingFor(w, h));
    stage.resize(w, h, devicePixelRatio);
    measure();
    draw(1);
  }
  function show() {
    root.dataset.scene = 'ready';
    route.display();
    window.scrollTo(0, 0);
    toggle.hidden = false;
    resize();
    setPlaying(playing);
  }
  function hide() {
    cancelAnimationFrame(frame);
    toggle.hidden = pet.hidden = true;
    for (const copy of document.querySelectorAll<HTMLElement>('.copy.scrolls')) {
      copy.classList.remove('scrolls');
      copy.style.removeProperty('max-height');
    }
    delete root.dataset.scene;
    delete root.dataset.area;
    root.classList.remove('crt');
    root.removeAttribute('data-playing');
  }
  canvas.addEventListener('webglcontextlost', hide);
  canvas.addEventListener('webglcontextrestored', show);
  try {
    show();
  } catch (e) {
    hide();
    throw e;
  }
  window.addEventListener('resize', () => {
    if (!toggle.hidden) resize();
  });
  void document.fonts.ready.then(measure);
  document.addEventListener('visibilitychange', start);
  calm.addEventListener('change', () => setPlaying(!calm.matches));
  toggle.onclick = () => setPlaying(!playing);

  function visit(cat: Cat, x: number, y: number) {
    collect(cat.coat);
    play([587, 784, 988], 0.21);
    if (!playing) return;
    cat.pet();
    const el = document.createElement('span');
    el.className = 'heart';
    el.textContent = '♥';
    el.style.left = x + 'px';
    el.style.top = y + 'px';
    el.addEventListener('animationend', () => el.remove());
    document.body.append(el);
  }
  pet.onclick = () => {
    const resident = stage.resident(route.current().cat);
    if (resident) visit(resident.cat, resident.x, resident.y);
  };
  for (const button of document.querySelectorAll<HTMLButtonElement>('[data-picnic]')) {
    button.onclick = () => {
      const cat = stage.resident(button.dataset.picnic as Coat, true);
      if (cat) visit(cat.cat, cat.x, cat.y);
    };
  }
  for (const control of document.querySelectorAll<HTMLButtonElement>('[data-toy]')) {
    control.onclick = () => {
      const model = route.current().scene;
      if (!model) return;
      const action = scenes[model].action;
      if (playing) stage.activateProject(action, time);
      if (action === 'party') {
        play([330, 494, 660, 784, 988, 784, 988]);
        if (playing) confetti();
        else {
          score.textContent = '✦ ♪ ♫ ✦';
          score.hidden = false;
          window.clearTimeout(actionTimer);
          actionTimer = window.setTimeout(() => (score.hidden = true), 1500);
        }
      } else if (action === 'desk') {
        play([932, 698]);
        control.setAttribute('aria-pressed', String(root.classList.toggle('crt')));
      } else if (action === 'library') {
        play([523, 392, 330, 494]);
        score.hidden = true;
        window.clearTimeout(actionTimer);
        actionTimer = window.setTimeout(
          () => {
            score.textContent = score.dataset.result + ' ' + (1 + Math.floor(Math.random() * 20)) + '!';
            score.hidden = false;
            play([880]);
          },
          playing ? 1050 : 0,
        );
      }
    };
  }
  window.addEventListener('pointerdown', (e) => {
    if (!e.isPrimary || e.button !== 0 || toggle.hidden) return;
    if (!backdrop(e)) {
      if (
        e.pointerType === 'touch' &&
        e.target instanceof Element &&
        e.target.closest('.copy,.intro') &&
        !e.target.closest('a,button')
      )
        grabbed = { x: e.clientX, y: e.clientY, id: e.pointerId };
      return;
    }
    if (route.current().area === 'home' && stage.overAlan(onScreen(e)) && playing) {
      stage.wave(time);
      play([523, 660, 784]);
      return;
    }
    const cat = !space(route.current()) && progress === 1 && stage.catAt(onScreen(e));
    if (cat) {
      visit(cat, e.clientX, e.clientY);
      return;
    }
    grabbed = { x: e.clientX, y: e.clientY, id: e.pointerId };
    if (e.pointerType === 'mouse') e.preventDefault();
  });
  window.addEventListener('pointermove', (e) => {
    if (toggle.hidden) return;
    if (grabbed?.id === e.pointerId) {
      if (playing) spin = Math.max(-52, Math.min(52, (120 * (e.clientX - grabbed.x)) / innerWidth));
      return;
    }
    if (e.pointerType !== 'mouse') return;
    stage.pointer = onScreen(e);
    const cat = !space(route.current()) && backdrop(e) && stage.catAt(stage.pointer);
    document.body.style.cursor =
      cat || (route.current().area === 'home' && playing && backdrop(e) && stage.overAlan(stage.pointer))
        ? 'pointer'
        : '';
  });
  window.addEventListener('pointerup', (e) => {
    if (grabbed?.id !== e.pointerId) return;
    const dx = e.clientX - grabbed.x,
      dy = e.clientY - grabbed.y;
    grabbed = null;
    if (Math.max(Math.abs(dx), Math.abs(dy)) >= 48)
      route.step(-Math.sign(Math.abs(dx) > Math.abs(dy) ? dx : dy), Math.abs(dx) > Math.abs(dy));
  });
  window.addEventListener('pointercancel', () => (grabbed = null));
  root.addEventListener('pointerleave', () => (stage.pointer = null));
}
