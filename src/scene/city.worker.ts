import { buildCity } from './city';

const city = buildCity();
const buffers = Object.values(city).flatMap((solid) => Object.values(solid).map((array) => array.buffer as ArrayBuffer));
(self as unknown as Worker).postMessage(city, buffers);
