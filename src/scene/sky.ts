import { BufferAttribute, BufferGeometry, GLSL3, Group, Mesh, Points, ShaderMaterial } from 'three';
import { createInkMaterial, outputs } from './ink';
import { dice } from './dice';
import { ink } from './palette';

const DISTANCE = 90;

const createStars = () => {
  const roll = dice(26);
  const count = 1500;
  const [positions, colors, sizes] = [new Float32Array(count * 3), new Float32Array(count * 3), new Float32Array(count)];
  const tones = ['#ffffff', '#dfe4fb', '#bcd0ff', '#ffe2b8', '#ffd0e6'].map(ink);
  for (let i = 0; i < count; i++) {
    const [turn, height] = [roll.between(0, Math.PI * 2), roll.between(-1, 1)];
    const flat = Math.sqrt(1 - height * height) * DISTANCE;
    positions.set([Math.cos(turn) * flat, height * DISTANCE, Math.sin(turn) * flat], i * 3);
    const { r, g, b } = roll.pick(tones);
    colors.set([r, g, b], i * 3);
    sizes[i] = roll.chance(0.07) ? roll.between(12, 20) : roll.between(1.8, 4.6);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(positions, 3));
  geometry.setAttribute('color', new BufferAttribute(colors, 3));
  geometry.setAttribute('size', new BufferAttribute(sizes, 1));
  return geometry;
};

const createStarMaterial = () =>
  new ShaderMaterial({
    glslVersion: GLSL3,
    vertexColors: true,
    transparent: true,
    premultipliedAlpha: true,
    depthWrite: false,
    uniforms: { uTime: { value: 0 }, uDensity: { value: 1 } },
    vertexShader: /* glsl */ `
      in float size;
      out vec3 vColor;
      out float vLight;
      out float vBig;
      uniform float uTime;
      uniform float uDensity;
      void main() {
        vColor = color;
        vBig = step(8.0, size);
        vLight = 0.72 + 0.28 * sin(uTime * 1.3 + position.x * 3.1 + position.y);
        gl_PointSize = size * uDensity;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      precision highp float;
      ${outputs}
      in vec3 vColor;
      in float vLight;
      in float vBig;
      void main() {
        vec2 p = abs(gl_PointCoord * 2.0 - 1.0);
        float dotted = 1.0 - smoothstep(0.7, 1.0, length(p));
        float spiked = 1.0 - smoothstep(0.32, 0.4, sqrt(p.x) * sqrt(p.y) + 0.36 * max(p.x, p.y));
        float alpha = mix(dotted, spiked, vBig) * vLight;
        if (alpha < 0.02) discard;
        outColor = vec4(vColor * alpha, alpha);
        outShape = vec4(0.0);
      }
    `,
  });

export class Sky extends Group {
  readonly moon: Mesh;
  readonly saturn: Mesh;
  private readonly stars = new Points(createStars(), createStarMaterial());

  constructor(moon: BufferGeometry, saturn: BufferGeometry) {
    super();
    const material = createInkMaterial();
    this.moon = new Mesh(moon, material);
    this.saturn = new Mesh(saturn, material);
    this.stars.frustumCulled = false;
    this.add(this.stars, this.moon, this.saturn);
  }

  /** `turn` is the longitude in radians, so the stars drift by as the planet turns. */
  update(time: number, turn: number, density: number) {
    this.stars.rotation.set(0.25, -turn * 0.35 + time * 0.004, 0);
    this.stars.material.uniforms.uTime!.value = time;
    this.stars.material.uniforms.uDensity!.value = density;
    this.saturn.rotation.set(0.42, time * 0.05, 0.36);
  }
}
