// Art for the GitHub profile, rendered offline from the same models as the site.
import { Mesh, MeshBasicMaterial, OrthographicCamera, Scene, Vector3, WebGLRenderer } from 'three';
import { getProfile } from '../../src/data/profile';
import { Cat, unpackCats } from '../../src/scene/cats';
import catsFile from '../../src/scene/cats.bin?url';
import { Outline, Shadow } from '../../src/scene/ink';
import { shotFor } from '../../src/scene/journey';
import { color } from '../../src/scene/palette';
import { openPicture, setStage } from './scenes';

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

function sunset(paint: CanvasRenderingContext2D, x: number, y: number) {
  const dusk = paint.createRadialGradient(x, y, 80, x, y, 900);
  dusk.addColorStop(0, '#ffac74');
  dusk.addColorStop(0.42, '#fb8393');
  dusk.addColorStop(0.67, '#744283');
  dusk.addColorStop(0.87, '#302357');
  dusk.addColorStop(1, '#161431');
  return dusk;
}

/** On narrow screens, put the title above the observatory. */
export const portrait = async () => {
  const { name, title, location } = getProfile('en').person;
  const [width, height] = [900, 710];
  const { canvas, stage } = await setStage(width, height, 1, { left: 0, top: 0, width: 1, height: 1, veil: [-2, -1] });
  stage.draw({ ...shotFor('home'), lon: -7, opening: 0.85, frame: 9, lift: 11 }, 4.5, 1);
  const { picture, paint } = await openPicture(width, height);
  paint.fillStyle = sunset(paint, 460, 882);
  paint.fillRect(0, 0, width, height);
  paint.drawImage(canvas, 0, 0, width, height);
  star(paint, 89, 212, 21, color.yellow);
  star(paint, 812, 186, 16, cream);
  paint.textAlign = 'center';
  lettering(paint, name, 107, '#ffcf68', '#e77e54', width / 2, 135);
  paint.fillStyle = cream;
  paint.font = "700 44px 'M PLUS 2 Variable'";
  paint.fillText(title, width / 2, 210);
  paint.fillStyle = color.cyan;
  paint.font = "600 35px 'M PLUS 2 Variable'";
  paint.fillText(location, width / 2, 263);
  return picture.toDataURL('image/webp', 0.9);
};

/** Alan waves once, then the banner stays on the last frame. */
export const openBanner = async () => {
  const { name, title, location } = getProfile('en').person;
  const [width, height] = [1440, 520];
  const { canvas, stage } = await setStage(width, height, 1, { left: 0.46, top: 0, width: 0.54, height: 1, veil: [0.37, 0.46] });
  const { picture, paint } = await openPicture(width, height);
  const dusk = sunset(paint, 1040, 710);
  const shot = { ...shotFor('home'), lon: -4, opening: 0.58, frame: 6.55, lift: 9.42 };
  const stars = [
    [46, 100],
    [380, 55],
    [1240, 64],
    [578, 162],
    [455, 85],
    [1357, 98],
    [36, 355],
    [684, 63],
  ] as const;
  return (progress: number) => {
    stage.draw(shot, 2.9 + progress * 4.4, 1 / 14);
    paint.fillStyle = dusk;
    paint.fillRect(0, 0, width, height);
    stars.forEach(([x, y], i) => star(paint, x, y, 11 + Math.sin(13 * progress + i * 2) * 6, i % 2 ? color.yellow : cream));
    // Stagger two shooting stars behind the observatory.
    for (const [start, x, y] of [
      [0.05, 840, 12],
      [0.54, 1440, 110],
    ] as const) {
      const t = (progress - start) * 3;
      if (t < 0 || t > 1) continue;
      paint.save();
      paint.translate(x - 356 * t, y + 146 * t);
      paint.rotate(-0.39);
      paint.globalAlpha = Math.sin(Math.PI * t);
      const tail = paint.createLinearGradient(0, 0, 230, 0);
      tail.addColorStop(0, cream);
      tail.addColorStop(1, '#ff89aa00');
      paint.fillStyle = tail;
      paint.fillRect(0, -2, 230, 4);
      star(paint, 0, 0, 18, cream);
      paint.restore();
    }
    paint.drawImage(canvas, 0, 0, width, height);
    paint.save();
    paint.translate(75, 198);
    paint.rotate(-0.069);
    name.split(' ').forEach((word, i) => {
      lettering(paint, word, 134, i ? '#ffcf68' : cream, i ? '#e77e54' : '#9d85cd');
      paint.translate(0, 124);
    });
    paint.restore();
    paint.fillStyle = cream;
    paint.font = "700 37px 'M PLUS 2 Variable'";
    paint.fillText(title, 80, 402);
    paint.fillStyle = color.cyan;
    paint.font = "600 30px 'M PLUS 2 Variable'";
    paint.fillText(location, 81, 452);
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
