export interface Flight {
  from: number;
  to: number;
  progress: number;
  turn: number;
}

interface Pose {
  arc: number;
  height: number;
  bank: number;
  boost: number;
  sky: number;
}

/** Keep the rocket and stars continuous when the next flight starts in midair. */
export class FlightPath {
  private previous: Flight | undefined;
  private pose: Pose | undefined;
  private interrupted: Pose | undefined;

  advance(flight: Flight) {
    const { from, to, progress: t } = flight;
    const launch = from === -1;
    const dir = from > to ? -1 : 1;
    const last = this.previous;
    const departing = !last || last.to !== to || last.from !== from || last.progress > t;
    if (departing) this.interrupted = !launch && last && last.progress < 1 ? this.pose : undefined;
    this.previous = flight;

    const arc = Math.sin(t * Math.PI) ** 2;
    const start = this.interrupted;
    const skyFrom = start?.sky ?? from;
    const pose = {
      arc,
      height: launch ? -8 * (1 - t) ** 4 + Math.sin(t * Math.PI) * 0.52 : arc * 0.32,
      bank: 0.65 * (launch ? 1 - t : 0) - arc * (dir > 0 ? 0.88 : -2.02),
      boost: launch ? 1 - t : arc,
      sky: skyFrom + (to - skyFrom) * t,
    };
    if (start && t < 0.5) {
      // Ease out of the previous pose before reaching the top of the new arc.
      const u = 2 * t;
      const blend = u * u * (3 - 2 * u);
      for (const key of ['arc', 'height', 'bank', 'boost'] as const) {
        pose[key] = start[key] + (pose[key] - start[key]) * blend;
      }
    }
    this.pose = pose;
    return { departing, dir, pose };
  }
}
