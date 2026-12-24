import { CircleGeometry } from 'three';
import { faces } from './d20';
import { Kit } from './kit';
import { color } from './palette';

// Strokes on a four by six grid. The round caps keep the figures legible
// even when a face occupies only a few pixels on a phone.
const digits = [
  [[0, 1, 1, 0, 3, 0, 4, 1, 4, 5, 3, 6, 1, 6, 0, 5, 0, 1]],
  [
    [0.5, 4.7, 2.3, 6, 2.3, 0],
    [0.5, 0, 4, 0],
  ],
  [[0, 5, 1, 6, 3, 6, 4, 5, 4, 4, 0, 0, 4, 0]],
  [[0, 6, 4, 6, 2, 3.4, 3, 3.4, 4, 2.4, 4, 1, 3, 0, 1, 0, 0, 0.8]],
  [[3.3, 0, 3.3, 6, 0, 2, 4.5, 2]],
  [[4, 6, 0, 6, 0, 3.4, 3, 3.4, 4, 2.4, 4, 1, 3, 0, 0, 0]],
  [[3.6, 6, 2, 6, 0, 4, 0, 1, 1, 0, 3, 0, 4, 1, 4, 2.5, 3, 3.5, 1, 3.5, 0, 2.5]],
  [[0, 6, 4, 6, 1.3, 0]],
  [[1, 3, 0, 4, 0, 5, 1, 6, 3, 6, 4, 5, 4, 4, 3, 3, 1, 3, 0, 2, 0, 1, 1, 0, 3, 0, 4, 1, 4, 2, 3, 3]],
  [[0.4, 0, 2, 0, 4, 2, 4, 5, 3, 6, 1, 6, 0, 5, 0, 3.5, 1, 2.5, 3, 2.5, 4, 3.5]],
];

export function buildDie() {
  const kit = new Kit();
  const cap = new CircleGeometry(0.54, 8);
  for (const { value, a, b, c, frame } of faces) {
    const ink = value === 20 ? '#4a235d' : '#281948';
    const look = { glow: 1, part: value };
    kit.triangle(
      [a.toArray(), b.toArray(), c.toArray()],
      value === 20 ? '#ffda79' : value % 3 ? color.violet : '#d6bbff',
      { part: value },
    );
    kit.within(frame, () => {
      const label = String(value);
      const scale = label.length === 1 ? 0.024 : 0.019;
      for (const [index, digit] of Array.from(label).entries()) {
        const shift = (index - (label.length - 1) / 2) * 6.2;
        kit.within({ at: [(shift - 2) * scale, -3 * scale - 0.012, 0.002], size: scale }, () => {
          for (const line of digits[Number(digit)]!) {
            for (let i = 0; i < line.length; i += 2) {
              const x = line[i]!,
                y = line[i + 1]!;
              kit.add(cap, ink, { ...look, at: [x, y, 0] });
              if (!i) continue;
              const dx = line[i - 2]! - x,
                dy = line[i - 1]! - y;
              kit.panel([1.08, Math.hypot(dx, dy)], ink, { ...look, at: [x, y, 0], turn: [0, 0, Math.atan2(-dx, dy)] });
            }
          }
          if (value === 6 || value === 9) kit.add(cap, ink, { ...look, at: [5.4, 0, 0] });
        });
      }
    });
  }
  return kit.build();
}
