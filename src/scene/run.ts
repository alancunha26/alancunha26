import { rollDuration } from './d20';
import { switchLanguage } from './language';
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
  const [stage] = await Promise.all([
    Stage.open(
      canvas,
      itinerary.companies.map((c) => c.model),
    ),
    document.fonts.ready,
    Promise.allSettled(Array.from(document.querySelectorAll<HTMLImageElement>('.album img'), (img) => img.decode())),
  ]);
  // Don't replace the static page under someone who already started reading it.
  if (!canvas.isConnected) {
    stage.dispose();
    return;
  }
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const pet = document.querySelector<HTMLButtonElement>('#pet')!;
  const masthead = document.querySelector<HTMLElement>('.masthead')!;
  const score = document.getElementById('score')!;
  const play = sounds();
  let playing = !calm.matches;
  let time = 4,
    last = 0,
    frame = 0,
    titleBottom = 0;
  let from: Destination,
    progress = 1,
    duration = 1,
    arrival = playing ? 0 : 1;
  let press: { x: number; y: number; id: number } | null = null;
  let actionTimer = 0;
  let revealAt = Infinity;
  const route = controller(itinerary, (before, next) => {
    window.clearTimeout(actionTimer);
    revealAt = Infinity;
    delete score.dataset.roll;
    progress = playing ? 0 : 1;
    from = before;
    arrival = 1;
    press = null;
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
    const letter = document.querySelector<HTMLElement>('#contact.active .letter');
    if (letter) {
      letter.classList.toggle('scrolls', letter.scrollHeight > letter.clientHeight);
      return;
    }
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
  function roll() {
    const value = 1 + Math.floor(Math.random() * 20);
    score.hidden = true;
    score.dataset.roll = String(value);
    revealAt = playing ? time + rollDuration : time;
    stage.rollDie(time, value, playing);
    if (!playing) draw(1);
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
          lon: shot.lon - enter * 22,
          lift: shot.lift + enter * 1.4,
          drop: leave * 1.55,
          frame: shot.frame + leave * 6,
        },
        time,
        step,
      );
    }
    if (time >= revealAt) {
      score.textContent = score.dataset.result + ' ' + score.dataset.roll + '!';
      score.hidden = false;
      revealAt = Infinity;
    }
    const resident = dest.cat && t >= 0.93 && arrival > 0.48 ? stage.resident(dest.cat) : undefined;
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
    stage.trackFrame(gap);
    draw(step);
    frame = requestAnimationFrame(tick);
  }
  function start() {
    cancelAnimationFrame(frame);
    if (document.hidden || toggle.hidden) return;
    if (!playing) {
      progress = arrival = 1;
      if (Number.isFinite(revealAt)) {
        stage.rollDie(time, Number(score.dataset.roll), false);
        revealAt = time;
      }
      delete root.dataset.travel;
      // A paused scene only needs one frame. Always draw it at full quality.
      resize();
      return;
    }
    last = performance.now();
    frame = requestAnimationFrame(tick);
  }
  function setPlaying(value: boolean) {
    playing = value;
    toggle.setAttribute('aria-pressed', String(!value));
    toggle.title = (value ? toggle.dataset.pause : toggle.dataset.play)!;
    toggle.setAttribute('aria-label', toggle.title);
    root.toggleAttribute('data-playing', value);
    if (!playing) {
      document.querySelectorAll('.heart,.spark').forEach((el) => el.remove());
      for (const motion of document.getAnimations()) {
        if (motion instanceof CSSTransition || motion.id === 'header') motion.cancel();
      }
    }
    start();
  }
  function resize() {
    const { clientWidth: w, clientHeight: h } = canvas;
    stage.clear(clearingFor(w, h));
    stage.resize(w, h, devicePixelRatio, { smooth: Math.min(w, h) <= 600, paused: !playing });
    measure();
    draw(1);
  }
  function show() {
    root.dataset.scene = 'ready';
    route.display();
    window.scrollTo(0, 0);
    toggle.hidden = false;
    if (playing) resize();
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
  switchLanguage(document.querySelector<HTMLAnchorElement>('.language')!, () => {
    route.announce();
    measure();
    const result = score.dataset.roll;
    if (result) score.textContent = score.dataset.result + ' ' + result + '!';
    if (!playing) draw(1);
  });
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
      } else if (action === 'library') roll();
    };
  }
  const onDie = (e: PointerEvent) => {
    const { scene } = route.current();
    return scene && scenes[scene].action === 'library' && progress === 1 && stage.overDie(onScreen(e));
  };
  window.addEventListener('pointerdown', (e) => {
    press = null;
    if (!e.isPrimary || e.button !== 0 || toggle.hidden || document.querySelector(':popover-open')) return;
    if (!(e.target instanceof Element) || e.target.closest('a,button,header,.manual,#atlas')) return;
    press = { x: e.clientX, y: e.clientY, id: e.pointerId };
  });
  window.addEventListener('pointerup', (e) => {
    if (press?.id !== e.pointerId) return;
    const dx = e.clientX - press.x;
    const dy = e.clientY - press.y;
    press = null;
    const distance = Math.max(Math.abs(dx), Math.abs(dy));
    if (e.pointerType === 'touch' && distance >= 48) {
      route.step(-Math.sign(Math.abs(dx) > Math.abs(dy) ? dx : dy));
      return;
    }
    if (distance > 8 || !backdrop(e) || toggle.hidden) return;
    if (onDie(e)) {
      roll();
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
  });
  window.addEventListener('pointermove', (e) => {
    if (toggle.hidden) return;
    if (e.pointerType !== 'mouse') return;
    stage.pointer = onScreen(e);
    const cat = !space(route.current()) && backdrop(e) && stage.catAt(stage.pointer);
    document.body.style.cursor =
      cat ||
      (backdrop(e) && onDie(e)) ||
      (route.current().area === 'home' && playing && backdrop(e) && stage.overAlan(stage.pointer))
        ? 'pointer'
        : '';
  });
  window.addEventListener('pointercancel', () => (press = null));
  root.addEventListener('pointerleave', () => (stage.pointer = null));
}
