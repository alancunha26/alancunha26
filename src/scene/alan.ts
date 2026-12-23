import { Group, Mesh } from 'three';
import type { City } from './city';
import { createInkMaterial } from './ink';
import { toGeometry } from './planet';

export class Alan extends Group {
  readonly head: Mesh;
  private readonly hand: Mesh;
  private start = 3.8;
  constructor(city: City) {
    super();
    const material = createInkMaterial();
    const make = (id: keyof City) => new Mesh(toGeometry(city[id]), material);
    this.head = make('alan');
    this.head.position.y = 1.975;
    const left = make('sleeve');
    left.position.set(0.389, 1.13, 0);
    left.rotation.z = -2.69;
    this.hand = left.clone();
    this.hand.position.x = -0.389;
    this.add(make('suit'), this.head, left, this.hand);
  }

  wave(time: number) {
    this.start = time;
  }

  update(time: number, look: { x: number; y: number } | null) {
    const phase = (time - this.start) % 11;
    const wave = phase < 2.4 && phase >= 0 ? Math.min(1, Math.sin((phase / 2.4) * Math.PI) * 3) : 0;
    this.hand.rotation.z = 2.67 + wave * (-1.65 + 0.33 * Math.sin(phase * 11));
    this.hand.rotation.x = 0.3 + 0.49 * wave;
    this.head.rotation.set(
      -0.12 - (look?.y ?? 0) * 0.17,
      (look?.x ?? Math.sin(time * 0.68) * 0.48) * 0.43,
      0.06 * Math.sin(time * 1.7) + wave * 0.086,
    );
    this.head.position.y = 1.975 + 0.016 * Math.sin(time * 2);
  }
}
