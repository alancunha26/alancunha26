const MAX_PIXELS = 3_600_000;
const MIN_PIXELS = 1_200_000;
const SHARP = 1.5;

/** Keep thin lines legible on a phone. Large screens still need a pixel budget. */
export class Resolution {
  private minimum = 1;
  private elapsed = 0;
  private frames = 0;
  private steady = 0;
  private upgraded = false;
  private retry = 0;
  maximum = 1;
  density = 1;

  resize(width: number, height: number, ratio: number) {
    // A moving browser toolbar should not undo the work of adapting to a slow GPU.
    const scale = this.density / this.maximum;
    const pixels = width * height;
    this.maximum = Math.min(Math.max(ratio, SHARP), 2, Math.sqrt(MAX_PIXELS / pixels));
    this.minimum = Math.min(SHARP, Math.sqrt(MIN_PIXELS / pixels));
    this.density = Math.max(this.minimum, scale * this.maximum);
  }

  /** Measure whole seconds so a browser capped at 30 FPS stays at full resolution. */
  sample(seconds: number) {
    if (seconds <= 0) return;
    // Limit the effect of one long stall without ignoring sustained low frame rates.
    this.elapsed += Math.min(seconds, 0.25);
    this.frames++;
    if (this.elapsed < 1) return;

    const fps = this.frames / this.elapsed;
    this.elapsed = this.frames = 0;
    this.steady = fps >= 28 ? this.steady + 1 : 0;
    const step = this.maximum / 8;
    const before = this.density;
    if (fps < 24) {
      // Back off if the last increase caused a slowdown. A sustained slowdown at
      // the lower resolution means the load changed independently of that increase.
      this.retry = this.upgraded ? 60 : 0;
      this.density = Math.max(this.minimum, before - step);
    } else if (this.retry > 0) {
      this.retry--;
    } else if (before < this.maximum && (fps >= 48 || this.steady >= 3)) {
      this.density = Math.min(this.maximum, before + step);
      this.steady = 0;
    }
    this.upgraded = this.density > before;
  }
}
