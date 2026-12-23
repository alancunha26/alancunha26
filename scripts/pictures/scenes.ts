// Runs in a browser page that scripts/render-pictures.mjs opens on the development server.
import { PerspectiveCamera, Scene, Vector3, WebGLRenderer } from 'three';
import { getProfile } from '../../src/data/profile';
import { Cat, unpackCats } from '../../src/scene/cats';
import catsFile from '../../src/scene/cats.bin?url';
import { sites } from '../../src/scene/globe';
import { shotFor } from '../../src/scene/journey';
import { Outline, Shadow } from '../../src/scene/ink';
import { color } from '../../src/scene/palette';
import { Stage, type Clearing } from '../../src/scene/stage';

const picnic = { ...shotFor('contact'), ...sites.picnic, tilt: 27, frame: 5.4, lift: 1.35 };

const setStage = async (width: number, height: number, density: number, clearing: Clearing) => {
  const canvas = document.createElement('canvas');
  const stage = await Stage.open(canvas, true);
  stage.clear(clearing);
  stage.resize(width, height, density);
  return { canvas, stage };
};

/** For browsers without WebGL 2. */
export const poster = async () => {
  const { canvas, stage } = await setStage(1600, 1000, 1, { left: 0.42, top: 0, width: 0.58, height: 1, veil: [0.35, 0.53] });
  stage.draw(shotFor('home'), 4, 1);
  return canvas.toDataURL('image/webp', 0.88);
};

/** The siamese from the opening scene, cropped to its face. */
export const icon = async (size: number) => {
  const canvas = document.createElement('canvas');
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: false, preserveDrawingBuffer: true });
  renderer.autoClear = false;
  renderer.setClearColor(0, 0);
  renderer.setSize(size, size, false);
  const cat = new Cat(unpackCats(await (await fetch(catsFile)).arrayBuffer()), { coat: 'seal', pose: 'sit' });
  cat.children.forEach((child) => (child.visible = child === cat.head));
  cat.head.position.set(0, 0, 0);
  cat.head.rotation.set(0, 0, 0);
  const scene = new Scene().add(cat);
  const camera = new PerspectiveCamera(14, 1, 1, 20);
  camera.position.set(0, 0.35, 5.9);
  camera.lookAt(0, 0.12, 0);
  const outline = new Outline(color.ink);
  outline.resize(size, size);
  outline.width = size / 48;
  new Shadow().render(renderer, scene, new Vector3(), 2);
  outline.render(renderer, scene, camera);
  return canvas.toDataURL('image/png');
};

const openPicture = async (width: number, height: number) => {
  await Promise.all([document.fonts.load("80px 'Dela Gothic One'"), document.fonts.load("600 30px 'M PLUS 2 Variable'")]);
  const picture = document.createElement('canvas');
  picture.width = width;
  picture.height = height;
  const paint = picture.getContext('2d')!;
  paint.fillStyle = color.night;
  paint.fillRect(0, 0, width, height);
  return { picture, paint };
};

/** A view of one place on the planet with a caption under it. */
export const postcard = async (shot: string, caption: string) => {
  const [width, height, strip] = [880, 620, 100];
  const { canvas, stage } = await setStage(width, height - strip, 1, { left: 0, top: 0, width: 1, height: 1, veil: [-2, -1] });
  for (let i = 0; i < 40; i++) stage.draw(shotFor(shot), 3, 0.1);
  const { picture, paint } = await openPicture(width, height);
  paint.drawImage(canvas, 0, 0);
  paint.fillStyle = color.ink;
  paint.fillRect(0, height - strip, width, 4);
  paint.fillStyle = '#c8d3f5';
  paint.font = "44px 'Dela Gothic One'";
  paint.fillText(caption, 36, height - 34);
  return picture.toDataURL('image/webp', 0.86);
};

/** Time runs forward and then back, so the last frame meets the first. */
export const openBanner = async (width: number, height: number) => {
  const { name, title, location } = getProfile('en').person;
  const { canvas, stage } = await setStage(width, height, 1, { left: 0.44, top: 0, width: 0.56, height: 1, veil: [0.3, 0.52] });
  const { picture, paint } = await openPicture(width, height);
  let last = 0;
  for (let i = 0; i < 40; i++) stage.draw(picnic, 0, 0.1);
  return (progress: number) => {
    const time = ((1 - Math.cos(progress * Math.PI * 2)) / 2) * 5;
    stage.draw(picnic, time, time - last);
    last = time;
    paint.fillStyle = color.night;
    paint.fillRect(0, 0, width, height);
    paint.drawImage(canvas, 0, 0);
    paint.fillStyle = '#c8d3f5';
    paint.font = `${height * 0.2}px 'Dela Gothic One'`;
    name.split(' ').forEach((word, i) => paint.fillText(word, width * 0.05, height * (0.36 + i * 0.2)));
    paint.fillStyle = color.yellow;
    paint.font = `600 ${height * 0.062}px 'M PLUS 2 Variable'`;
    [title, location].forEach((line, i) => paint.fillText(line, width * 0.052, height * (0.7 + i * 0.09)));
    return picture.toDataURL('image/png');
  };
};
