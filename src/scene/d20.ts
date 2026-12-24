import { IcosahedronGeometry, Matrix4, Quaternion, Vector3 } from 'three';

// Pairs on opposite sides add up to 21. Use the same coordinate frame to
// print each face in the worker and orient it towards the player after a roll.
const numbers = [20, 2, 12, 14, 4, 18, 8, 10, 16, 6, 7, 9, 19, 1, 17, 5, 15, 3, 13, 11];
const vertices = new IcosahedronGeometry(0.5, 0).getAttribute('position');

export const faces = numbers.map((value, i) => {
  const corner = (n: number) => new Vector3().fromBufferAttribute(vertices, i * 3 + n);
  const a = corner(0),
    b = corner(1),
    c = corner(2);
  const center = a.clone().add(b).add(c).divideScalar(3);
  const normal = center.clone().normalize();
  const up = a.clone().sub(center).normalize();
  const right = new Vector3().crossVectors(up, normal);
  const frame = new Matrix4().makeBasis(right, up, normal).setPosition(center);
  const upright = new Quaternion().setFromRotationMatrix(frame).invert();
  return { value, a, b, c, frame, upright };
});

export const rollDuration = 1.28;

const axis = new Vector3(1, 0.75, -0.32).normalize();
const spin = new Quaternion();

export class Roll {
  private start = -Infinity;
  private from = new Quaternion();
  private result = faces[0]!;
  private readonly turn = new Quaternion();

  begin(time: number, value: number, animate: boolean) {
    this.start = animate ? time : -Infinity;
    this.from.copy(this.turn);
    this.result = faces.find((face) => face.value === value)!;
  }

  progress(time: number) {
    return Math.max(0, Math.min(1, (time - this.start) / rollDuration));
  }

  // Rotation in the die's local frame. The last turn slows as the face lands.
  rotation(time: number, facing: Quaternion) {
    const t = this.progress(time);
    this.turn.copy(facing).multiply(this.result.upright);
    if (t < 1) {
      this.turn.slerp(this.from, 1 - t * t * (3 - 2 * t));
      this.turn.multiply(spin.setFromAxisAngle(axis, -4 * Math.PI * (1 - t) ** 2));
    }
    return this.turn;
  }
}
