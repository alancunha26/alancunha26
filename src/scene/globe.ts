import { Matrix4, Vector3 } from 'three';

export const RADIUS = 8;
export const DEGREE = Math.PI / 180;

/** The floor height of every landmark. */
export const FLOOR = 0.28;

/** How far the rails stand above the ground. */
export const TRACK_LIFT = 0.1;

export type Spot = readonly [number, number, number];

export interface Site {
  lat: number;
  lon: number;
}

/** Where everything is. The page moves the camera to these spots. */
export const sites = {
  observatory: { lat: 90, lon: -35 },
  sloparty: { lat: 37, lon: 0 },
  dotfiles: { lat: 37, lon: 120 },
  importers: { lat: 37, lon: 240 },
  picnic: { lat: -44, lon: 180 },
} satisfies Record<string, Site>;

/** Stops run east from the last project, so the tram keeps going one way. */
export const stopLongitude = (index: number) => 300 + index * 34;

/** The direction of a point on the planet. Longitude grows to the east, which is right on screen. */
export const direction = ({ lat, lon }: Site) =>
  new Vector3(
    Math.cos(lat * DEGREE) * Math.sin(lon * DEGREE),
    Math.sin(lat * DEGREE),
    Math.cos(lat * DEGREE) * Math.cos(lon * DEGREE),
  );

/** Stands upright on the planet: x is east, y is up and z is south, towards the viewer. */
export const standing = (site: Site, yaw = 0) => {
  const up = direction(site);
  const east = new Vector3(Math.cos(site.lon * DEGREE), 0, -Math.sin(site.lon * DEGREE));
  const south = new Vector3().crossVectors(east, up);
  return new Matrix4()
    .makeBasis(east, up, south)
    .setPosition(up.multiplyScalar(RADIUS))
    .multiply(new Matrix4().makeRotationY(yaw));
};
