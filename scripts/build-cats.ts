// Turns the cat solids into one packed file that the scene loads.
// Run: node scripts/build-cats.ts
import { writeFileSync } from 'node:fs';
import * as poses from './cats/poses.ts';
import { mesh } from './cats/solid.ts';

const CELL = { head: 0.031, body: 0.044 };
const RANGE = 2;

const sections: Record<string, { vertices: number; indices: number }> = {};
const chunks: Buffer[] = [];

for (const [name, { parts, low, high }] of Object.entries(poses)) {
  const { positions, normals, fur, indices } = mesh(parts, low, high, name === 'head' ? CELL.head : CELL.body);
  const vertices = positions.length / 3;
  const place = Int16Array.from(positions, (value) => Math.round((value / RANGE) * 32767));
  const facing = Int8Array.from(normals, (value) => Math.round(value * 127));
  const coat = Uint8Array.from(fur, (value, i) => Math.round(i % 2 ? value * 32 : value * 255));
  if (vertices > 65535) throw new Error(`${name} has too many vertices for 16-bit indices`);
  for (const part of [place, facing, coat, Uint16Array.from(indices)]) {
    const bytes = Buffer.from(part.buffer);
    chunks.push(bytes, Buffer.alloc((4 - (bytes.length % 4)) % 4));
  }
  sections[name] = { vertices, indices: indices.length };
  console.log(`${name}: ${vertices} vertices, ${indices.length / 3} triangles`);
}

writeFileSync(new URL('../src/scene/cats.bin', import.meta.url), Buffer.concat(chunks));
writeFileSync(new URL('../src/scene/cats.json', import.meta.url), `${JSON.stringify({ range: RANGE, sections })}\n`);
