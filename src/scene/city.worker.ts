import type { World } from '../data/models';
import { buildCity } from './city';
import { smallWorld } from './spacecraft';

self.onmessage = ({ data }: MessageEvent<World[]>) => {
  const city = buildCity();
  const worlds = data.map(smallWorld);
  const buffers = [...Object.values(city), ...worlds].flatMap((solid) =>
    Object.values(solid).map((array) => array.buffer as ArrayBuffer),
  );
  (self as unknown as Worker).postMessage({ city, worlds }, buffers);
};
