import { Mesh, MeshBasicMaterial, OrthographicCamera, Scene, Vector3, WebGLRenderer } from 'three';
import { getProfile } from '../../src/data/profile';
import { Cat, unpackCats } from '../../src/scene/cats';
import catsFile from '../../src/scene/cats.bin?url';
import { Outline, Shadow } from '../../src/scene/ink';
import { dice } from '../../src/scene/dice';
import { shotFor } from '../../src/scene/journey';
import { color } from '../../src/scene/palette';
import { openPicture, setStage } from './scenes';
import stargazers from './stargazers.webp?url';
import loop from './stargazers.webm?url';

const cream = '#fff4d7';
const ink = '#15112f';

function star(paint: CanvasRenderingContext2D, x: number, y: number, radius: number, fill: string) {
  paint.save();
  paint.translate(x, y);
  paint.beginPath();
  paint.moveTo(0, -radius);
  for (let i = 0; i < 4; i++) {
    paint.quadraticCurveTo(0.12 * radius, -0.12 * radius, radius, 0);
    paint.rotate(Math.PI / 2);
  }
  paint.fillStyle = fill;
  paint.fill();
  paint.restore();
}

function lettering(paint: CanvasRenderingContext2D, text: string, size: number, fill: string, depth: string, x = 0, y = 0) {
  paint.font = size + "px 'Dela Gothic One'";
  paint.lineJoin = 'round';
  paint.lineWidth = size * 0.072;
  paint.strokeStyle = ink;
  paint.strokeText(text, x, y);
  paint.strokeText(text, x, y + size * 0.063);
  paint.fillStyle = depth;
  paint.fillText(text, x, y + size * 0.063);
  paint.fillStyle = fill;
  paint.fillText(text, x, y);
}

async function loadImage(url: string) {
  const image = new Image();
  image.src = url;
  await image.decode();
  return image;
}

function sky(paint: CanvasRenderingContext2D, progress?: number) {
  const dusk = paint.createRadialGradient(1070, 665, 50, 1070, 665, 810);
  dusk.addColorStop(0, '#ffb76a');
  dusk.addColorStop(0.27, '#ff7883');
  dusk.addColorStop(0.46, '#b63b8e');
  dusk.addColorStop(0.72, '#421777');
  dusk.addColorStop(1, '#130d39');
  paint.fillStyle = dusk;
  paint.fillRect(0, -240, 1600, 840);
  const phase = (progress ?? 0) * 2 * Math.PI;
  const random = dice(26);
  for (let i = 0; i < 460; i++) {
    const x = random.between(0, 1600);
    const y = random.between(-240, 530);
    paint.globalAlpha = random.between(0.16, 0.8);
    if (progress !== undefined && i % 4 === 0) paint.globalAlpha *= 0.7 + 0.3 * Math.cos(phase * 3 + i);
    paint.fillStyle = random.pick([cream, color.cyan, color.blossom]);
    paint.beginPath();
    paint.arc(x, y, random.between(0.5, 2), 0, 2 * Math.PI);
    paint.fill();
  }
  paint.globalAlpha = 1;
  const stars = [
    [62, 94], [679, 236], [806, 35], [1232, 98],
    [1560, 193], [1384, 265], [602, -146], [1524, -57],
  ] as const;
  stars.forEach(([x, y], i) => star(paint, x, y, 11 + Math.sin(2 * phase + i * 2) * 5, i % 2 ? color.yellow : cream));

  const meteors = [
    [898, 136, 0.442], [1352, 143, 0.507], [1220, 85, 6.8],
    [930, 136, 5.3], [1410, 125, 3.8], [1160, 96, 2.13],
  ] as const;
  for (const [x, y, offset] of meteors) {
    const t = ((progress ?? 0) * 8 + offset) % 8;
    if (t >= 1) continue;
    paint.save();
    paint.translate(x + 376 * (0.5 - t), y - 144 * (0.5 - t));
    paint.rotate(-0.366);
    if (paint.canvas.width < 1600) paint.scale(0.69, 0.69);
    paint.globalAlpha = Math.sin(Math.PI * t);
    const tail = paint.createLinearGradient(0, 0, 258, 0);
    tail.addColorStop(0, cream);
    tail.addColorStop(1, '#ff89aa00');
    paint.shadowColor = '#ffae51';
    paint.shadowBlur = 17;
    paint.fillStyle = tail;
    paint.beginPath();
    paint.moveTo(0, -4);
    paint.lineTo(260, 0);
    paint.lineTo(0, 4);
    paint.fill();
    star(paint, 0, 0, 22, color.yellow);
    star(paint, 0, 0, 17, cream);
    paint.restore();
  }
}

export const portrait = async () => {
  const { name, title, location } = getProfile('en').person;
  const { picture, paint } = await openPicture(1060, 840);
  paint.save();
  paint.translate(-540, 240);
  sky(paint);
  paint.drawImage(await loadImage(stargazers), 0, 0);
  paint.restore();
  paint.textAlign = 'center';
  lettering(paint, name, 122, '#ffcf68', '#e77e54', 530, 142);
  paint.fillStyle = cream;
  paint.font = "700 52px 'M PLUS 2 Variable'";
  paint.fillText(title, 530, 225);
  paint.fillStyle = color.cyan;
  paint.font = "600 41px 'M PLUS 2 Variable'";
  paint.fillText(location, 530, 286);
  return picture.toDataURL('image/webp', 0.94);
};

function fireflies(paint: CanvasRenderingContext2D, progress: number) {
  const random = dice(17);
  const phase = progress * 2 * Math.PI;
  paint.save();
  paint.fillStyle = cream;
  paint.shadowColor = color.yellow;
  paint.shadowBlur = 8;
  for (let i = 0; i < 22; i++) {
    const x = random.between(505, 1610) + 27 * Math.sin(phase + i);
    const y = random.between(470, 590) - 21 * Math.cos(phase * 2 + i);
    paint.globalAlpha = 0.42 + 0.38 * Math.sin(phase * 3 + 5 * i);
    paint.beginPath();
    paint.arc(x, y, random.between(1.2, 3), 0, 2 * Math.PI);
    paint.fill();
  }
  paint.restore();
}

export const openBanner = async () => {
  const { name, title, location } = getProfile('en').person;
  const scene = await loadImage(stargazers);
  const video = document.createElement('video');
  await new Promise<void>((resolve, reject) => {
    video.onloadeddata = () => resolve();
    video.onerror = () => reject(video.error);
    video.src = loop;
  });
  const { picture, paint } = await openPicture(scene.width, scene.height);
  const veil = paint.createLinearGradient(0, 0, 634, 0);
  veil.addColorStop(0, '#130d3955');
  veil.addColorStop(0.56, '#130d39fa');
  veil.addColorStop(0.86, '#180d40e5');
  veil.addColorStop(1, '#180d4000');
  return async (progress?: number) => {
    sky(paint, progress);
    if (progress === undefined) {
      paint.drawImage(scene, 0, 0);
    } else {
      await new Promise<void>((resolve, reject) => {
        video.onseeked = () => resolve();
        video.onerror = () => reject(video.error);
        video.currentTime = video.duration * progress;
      });
      paint.drawImage(video, 0, 0, scene.width, scene.height);
      fireflies(paint, progress);
    }
    paint.fillStyle = veil;
    paint.fillRect(0, 0, 634, 600);
    star(paint, 393, 52, 17, color.yellow);
    star(paint, 510, 118, 11, cream);
    paint.save();
    paint.translate(67, 216);
    paint.rotate(-0.069);
    name.split(' ').forEach((word, i) => {
      lettering(paint, word, 141, i ? '#ffcf68' : cream, i ? '#e77e54' : '#9d85cd');
      paint.translate(0, 137);
    });
    paint.restore();
    paint.fillStyle = cream;
    paint.font = "700 38px 'M PLUS 2 Variable'";
    paint.fillText(title, 72, 450);
    paint.fillStyle = color.cyan;
    paint.font = "600 32px 'M PLUS 2 Variable'";
    paint.fillText(location, 73, 507);
    return picture.toDataURL('image/png');
  };
};

const games = {
  sloparty: { title: 'Sloparty', frame: 3.85, lift: 1.27, shell: '#fb7588', shadow: '#a33c69', edge: '#ffc7b9' },
  dotfiles: { title: 'Dotfiles', frame: 2.78, lift: 1.86, shell: '#86ceff', shadow: '#4666b3', edge: '#cef5ff' },
  importers: { title: 'D&D notes', frame: 4.13, lift: 1.8, shell: '#c4a1fc', shadow: '#7552bd', edge: '#fde2ff' },
};

export const cartridge = async (id: keyof typeof games) => {
  const { title, frame, lift, shell, shadow, edge } = games[id];
  const { picture, paint } = await openPicture(720, 674);
  paint.clearRect(0, 0, 720, 674);
  paint.lineJoin = paint.lineCap = 'round';
  function box(x: number, y: number, w: number, h: number, radius: number, fill: string, line = 0) {
    paint.beginPath();
    paint.roundRect(x, y, w, h, radius);
    paint.fillStyle = fill;
    paint.fill();
    if (line) {
      paint.strokeStyle = ink;
      paint.lineWidth = line;
      paint.stroke();
    }
  }

  // A moulded shell with a bevel, finger grips and a recessed sticker.
  box(15, 28, 690, 632, 46, shadow, 13);
  box(15, 13, 690, 625, 46, edge, 12);
  box(23, 30, 674, 599, 37, shell);
  for (const x of [22, 556]) {
    for (let y = 45; y < 110; y += 23) {
      box(x, y + 4, 142, 10, 5, edge);
      box(x, y, 142, 10, 5, shadow);
    }
  }
  box(178, 35, 364, 78, 39, edge);
  box(178, 30, 364, 78, 39, shadow);
  box(183, 38, 354, 70, 35, shell);
  paint.textAlign = 'center';
  paint.fillStyle = ink;
  paint.font = "800 33px 'M PLUS 2 Variable'";
  paint.letterSpacing = '5px';
  paint.fillText('AC / 0' + (Object.keys(games).indexOf(id) + 1), 362, 86);
  paint.letterSpacing = '0px';
  box(59, 137, 602, 444, 26, edge);
  box(59, 128, 602, 444, 26, shadow);
  box(68, 138, 584, 427, 20, ink, 8);
  paint.save();
  paint.clip();
  const { canvas, stage } = await setStage(584, 350, 2, { left: 0, top: 0, width: 1, height: 1, veil: [-2, -1] });
  stage.draw({ ...shotFor(id), tilt: 22, frame, lift }, 3, 1);
  paint.fillStyle = shadow;
  paint.fillRect(68, 138, 584, 350);
  paint.drawImage(canvas, 68, 138, 584, 350);
  paint.beginPath();
  paint.moveTo(68, 469);
  paint.lineTo(652, 431);
  paint.lineTo(652, 565);
  paint.lineTo(68, 565);
  paint.fillStyle = ink;
  paint.fill();
  paint.translate(360, 532);
  paint.rotate(-0.065);
  lettering(paint, title, id === 'importers' ? 75 : 88, cream, shadow);
  paint.restore();
  paint.beginPath();
  paint.moveTo(324, 593);
  paint.lineTo(396, 593);
  paint.lineTo(360, 619);
  paint.closePath();
  paint.fillStyle = shadow;
  paint.fill();
  return picture.toDataURL('image/webp', 0.91);
};

/** Render one shared head mesh, then the four coats applied to it. */
export const bonus = async () => {
  const { picture, paint } = await openPicture(1600, 320);
  const shapes = unpackCats(await (await fetch(catsFile)).arrayBuffer());
  const renderer = new WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true });
  renderer.setSize(3200, 640, false);
  renderer.autoClear = false;
  const scene = new Scene();
  const camera = new OrthographicCamera(-3.5, 3.5, 0.7, -0.7, 1, 10);
  camera.position.set(0, 0.13, 5);
  const outline = new Outline(ink);
  outline.resize(3200, 640);
  outline.width = 5;
  const coats = ['seal', 'calico', 'lilac', 'lynx'] as const;
  coats.forEach((coat, i) => {
    const cat = new Cat(shapes, { coat, pose: 'sit', wink: coat === 'lynx' });
    cat.gaze.set((1.5 - i) * 0.48, i % 2 ? 0.5 : -0.2);
    cat.update(2);
    cat.head.position.set(-1.08 + i * 1.29, 0, 0);
    scene.add(cat.head);
  });
  new Shadow().render(renderer, scene, new Vector3(), 3.5);
  outline.render(renderer, scene, camera);
  const wire = new Mesh(shapes.head, new MeshBasicMaterial({ color: color.cyan, wireframe: true }));
  wire.position.x = -2.78;
  wire.rotation.y = 0.4;
  renderer.render(wire, camera);

  paint.fillStyle = color.slate;
  for (let x = 0; x < 1600; x += 32) paint.fillRect(x, 0, 1, 320);
  for (let y = 0; y < 320; y += 32) paint.fillRect(0, y, 1600, 1);
  paint.drawImage(renderer.domElement, 0, 0, 1600, 320);
  paint.strokeStyle = color.yellow;
  paint.lineWidth = 9;
  paint.lineCap = paint.lineJoin = 'round';
  paint.stroke(new Path2D('M315 160 H381 M353 132 L381 160 L353 188'));
  return picture.toDataURL('image/webp', 0.92);
};
