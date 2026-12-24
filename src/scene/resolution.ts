const MAX_PIXELS = 3_600_000;
const MIN_PIXELS = 1_200_000;
const SHARP = 1.5;

/** Keep thin lines legible on a phone. Large screens still need a pixel budget. */
export class Resolution {
  private minimum = 1;
  private elapsed = 0;
  private frames = 0;
  private steady = 0;
  private trial = 0;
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
    this.elapsed += Math.min(seconds, 0.2);
    this.frames++;
    if (this.elapsed < 1) return;

    const fps = this.frames / this.elapsed;
    this.trial = Math.max(0, this.trial - this.elapsed);
    this.retry = Math.max(0, this.retry - this.elapsed);
    this.elapsed = this.frames = 0;
    this.steady = fps >= 28 ? this.steady + 1 : 0;
    const step = this.maximum / 8;
    if (fps < 24) {
      // A busier part of the scene can expose an unsustainable increase seconds later.
      // Keep the delay through further drops unless even the lowest setting stalls.
      if (this.density === this.minimum && fps < 18) this.retry = 0;
      else if (this.trial > 0) this.retry = 60;
      this.density = Math.max(this.minimum, this.density - step);
    } else if (this.density < this.maximum && this.retry === 0 && (fps >= 48 || this.steady >= 3)) {
      this.density = Math.min(this.maximum, this.density + step);
      this.trial = 10;
      this.steady = 0;
    }
  }
}
