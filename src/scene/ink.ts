import {
  Color,
  DepthTexture,
  DoubleSide,
  GLSL3,
  HalfFloatType,
  LinearFilter,
  Mesh,
  NearestFilter,
  NoBlending,
  OrthographicCamera,
  PlaneGeometry,
  Scene,
  ShaderMaterial,
  UnsignedIntType,
  Vector2,
  Vector3,
  Vector4,
  WebGLRenderTarget,
  type Camera,
  type Matrix4,
  type PerspectiveCamera,
  type WebGLRenderer,
} from 'three';
import { FXAAShader } from 'three/addons/shaders/FXAAShader.js';
import { ink } from './palette';

export const LAMP_COUNT = 10;

/** Shared by every material: one moon, its shadow map, and the street lamps. */
export const light = {
  uMoon: { value: new Vector3(-0.55, 0.75, 0.6).normalize() },
  uShadowMap: { value: null as DepthTexture | null },
  uShadowMatrix: { value: null as Matrix4 | null },
  uShade: { value: ink('#7672b8') },
  uRim: { value: ink('#82aaff') },
  uLamps: { value: Array.from({ length: LAMP_COUNT }, () => new Vector4(0, 0, 0, 0)) },
  uLampColors: { value: Array.from({ length: LAMP_COUNT }, () => new Color(0, 0, 0)) },
  uTime: { value: 0 },
};

export const lighting = /* glsl */ `
uniform vec3 uMoon;
uniform sampler2D uShadowMap;
uniform mat4 uShadowMatrix;
uniform vec3 uShade;
uniform vec3 uRim;
uniform vec4 uLamps[${LAMP_COUNT}];
uniform vec3 uLampColors[${LAMP_COUNT}];

float edge(float value, float at) {
  float width = max(fwidth(value), 1e-4) * 0.75;
  return smoothstep(at - width, at + width, value);
}

/** Like edge, but with a fixed softness, because derivatives are undefined inside a loop. */
float band(float value, float at) {
  return smoothstep(at - 0.005, at + 0.005, value);
}

float moonlight(vec3 world, vec3 normal) {
  vec4 coord = uShadowMatrix * vec4(world + normal * 0.05, 1.0);
  vec3 at = coord.xyz / coord.w * 0.5 + 0.5;
  if (any(lessThan(at, vec3(0.0))) || any(greaterThan(at, vec3(1.0)))) return 1.0;
  float seen = 0.0;
  vec2 texel = 0.75 / vec2(textureSize(uShadowMap, 0));
  for (int i = 0; i < 4; i++) {
    vec2 offset = vec2(float(i & 1) * 2.0 - 1.0, float(i >> 1) * 2.0 - 1.0) * texel;
    seen += step(at.z - 0.0009, texture(uShadowMap, at.xy + offset).r);
  }
  return seen * 0.25;
}

vec3 paint(vec3 base, vec3 shade, float lamplight, vec3 world, vec3 normal, vec3 toEye) {
  float facing = dot(normal, uMoon);
  float lit = min(band(facing, 0.06), smoothstep(0.3, 0.7, moonlight(world, normal)));
  vec3 color = base * mix(shade, vec3(1.0), lit);
  color = mix(color, base * 1.06 + 0.035, lit * band(facing, 0.72));
  for (int i = 0; i < ${LAMP_COUNT}; i++) {
    vec3 path = uLamps[i].xyz - world;
    float reach = (1.0 - length(path) / max(uLamps[i].w, 1e-3)) * step(-0.15, dot(normal, normalize(path)));
    float pool = band(reach, 0.02) * 0.22 + band(reach, 0.34) * 0.24 + band(reach, 0.62) * 0.3;
    color += (base * 0.85 + 0.1) * uLampColors[i] * pool * lamplight;
  }
  float grazing = 1.0 - max(dot(normal, toEye), 0.0);
  float rim = band(grazing + 0.35 * dot(normal, normalize(vec3(0.9, 0.5, -0.4))), 0.98);
  return mix(color, uRim, rim * 0.55);
}
`;

const vertexShader = /* glsl */ `
in float glow;
in float part;
out vec3 vColor;
out vec3 vWorld;
out vec3 vNormal;
out float vDepth;
out float vGlow;
flat out float vPart;

void main() {
  vec4 world = modelMatrix * vec4(position, 1.0);
  vec4 view = viewMatrix * world;
  vColor = color;
  vWorld = world.xyz;
  vNormal = normalize(mat3(modelMatrix) * normal);
  vDepth = -view.z;
  vGlow = glow;
  vPart = part * 0.25;
  gl_Position = projectionMatrix * view;
}
`;

/** `layout` 0 is the colour. `layout` 1 feeds the outline pass: normal, part id and depth. */
export const outputs = /* glsl */ `
layout(location = 0) out vec4 outColor;
layout(location = 1) out vec4 outShape;
`;

const fragmentShader = /* glsl */ `
precision highp float;
${outputs}
in vec3 vColor;
in vec3 vWorld;
in vec3 vNormal;
in float vDepth;
in float vGlow;
flat in float vPart;
uniform float uTime;
${lighting}

void main() {
  vec3 normal = normalize(vNormal) * (gl_FrontFacing ? 1.0 : -1.0);
  vec3 toEye = normalize(cameraPosition - vWorld);
  float beat = fract(vGlow * 13.0) * 6.2832;
  float light = vGlow > 0.95 ? 1.0 : vGlow * step(-0.35, sin(uTime * (1.2 + vGlow) + beat));
  outColor = vec4(mix(paint(vColor, uShade, 1.0, vWorld, normal, toEye), vColor, light), 1.0);
  outShape = vec4(normal.xy, vPart, vDepth);
}
`;

/** The material for everything built from the kit. Colour, glow and part come from the geometry. */
export const createInkMaterial = () =>
  new ShaderMaterial({
    glslVersion: GLSL3,
    vertexColors: true,
    side: DoubleSide,
    uniforms: light,
    vertexShader,
    fragmentShader,
  });

const SHADOW_SIZE = 2048;

export class Shadow {
  private readonly camera = new OrthographicCamera(-1, 1, 1, -1, 0.1, 60);
  private readonly target = new WebGLRenderTarget(SHADOW_SIZE, SHADOW_SIZE, {
    depthTexture: new DepthTexture(SHADOW_SIZE, SHADOW_SIZE, UnsignedIntType),
    minFilter: NearestFilter,
    magFilter: NearestFilter,
  });

  constructor() {
    light.uShadowMap.value = this.target.depthTexture;
  }

  /** Covers `reach` world units around `focus`, so a close view gets sharper shadows. */
  render(renderer: WebGLRenderer, scene: Scene, focus: Vector3, reach: number) {
    this.camera.left = this.camera.bottom = -reach;
    this.camera.right = this.camera.top = reach;
    this.camera.updateProjectionMatrix();
    this.camera.position.copy(focus).addScaledVector(light.uMoon.value, this.camera.far / 2);
    this.camera.lookAt(focus);
    this.camera.updateMatrixWorld();
    light.uShadowMatrix.value = this.camera.projectionMatrix.clone().multiply(this.camera.matrixWorldInverse);
    const map = light.uShadowMap.value;
    light.uShadowMap.value = null;
    renderer.setRenderTarget(this.target);
    renderer.clear();
    renderer.render(scene, this.camera);
    light.uShadowMap.value = map;
  }
}

/** Draws the scene, then traces an ink line wherever depth, direction or part changes. */
export class Outline {
  private readonly target = new WebGLRenderTarget(1, 1, { count: 2, samples: 4 });
  private composite: WebGLRenderTarget | null = null;
  private readonly fxaa = new ShaderMaterial({
    ...FXAAShader,
    uniforms: { tDiffuse: { value: null }, resolution: { value: new Vector2() } },
    depthTest: false,
    depthWrite: false,
    blending: NoBlending,
  });
  private readonly screen = new Scene();
  private readonly flat = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private readonly material: ShaderMaterial;

  constructor(lineColor: string, printCell = 0) {
    const [color, shape] = this.target.textures as [WebGLRenderTarget['texture'], WebGLRenderTarget['texture']];
    color.minFilter = color.magFilter = LinearFilter;
    shape.type = HalfFloatType;
    shape.minFilter = shape.magFilter = NearestFilter;
    this.material = new ShaderMaterial({
      glslVersion: GLSL3,
      depthTest: false,
      depthWrite: false,
      blending: NoBlending,
      uniforms: {
        uColor: { value: color },
        uShape: { value: shape },
        uTexel: { value: new Vector2() },
        uLine: { value: ink(lineColor) },
        uCell: { value: printCell },
        uWidth: { value: 1.5 },
        uVeil: { value: new Vector2(-2, -1) },
      },
      vertexShader: /* glsl */ `
        out vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = vec4(position.xy, 0.0, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        precision highp float;
        layout(location = 0) out vec4 outColor;
        in vec2 vUv;
        uniform sampler2D uColor;
        uniform sampler2D uShape;
        uniform vec2 uTexel;
        uniform vec3 uLine;
        uniform float uWidth;
        uniform float uCell;
        uniform vec2 uVeil;

        float difference(vec4 a, vec4 b) {
          if (max(a.z, b.z) > 100.0) return 0.0;
          float da = a.w == 0.0 ? 1e3 : a.w;
          float db = b.w == 0.0 ? 1e3 : b.w;
          float depth = smoothstep(0.012, 0.03, abs(da - db) / min(da, db));
          float turn = smoothstep(0.55, 0.95, length(a.xy - b.xy));
          float part = smoothstep(0.2, 0.6, abs(a.z - b.z));
          return max(depth, max(turn * 0.85, part));
        }

        void main() {
          vec4 base = texture(uColor, vUv);
          float line = 0.0;
          for (int i = 0; i < 4; i++) {
            float angle = float(i) * 0.7853982 + 0.2;
            vec2 step = vec2(cos(angle), sin(angle)) * uTexel * uWidth * 0.5;
            line += difference(texture(uShape, vUv + step), texture(uShape, vUv - step));
          }
          line = smoothstep(0.35, 2.0, line);
          float cover = max(base.a, line);
          float solid = step(0.01, texture(uShape, vUv).w + line);
          float clear = smoothstep(uVeil.x, uVeil.y, vUv.x);
          float veil = mix(mix(0.3, 1.0, clear), clear, solid);
          outColor = vec4(mix(base.rgb, uLine * cover, line), cover) * veil;
          if (uCell > 0.0 && cover > 0.0) {
            vec2 screen = mat2(0.866,0.5,-0.5,0.866) * gl_FragCoord.xy / uCell;
            vec2 dotXY = fract(screen) - 0.5;
            float value = dot(outColor.rgb, vec3(.25,.6,.15));
            float density = 1.0 - smoothstep(.13,.96,value);
            float tone = 1.0 - smoothstep(.51*density-.04,.51*density+.04,dot(dotXY,dotXY));
            vec3 paper = vec3(.975,.949,.867);
            vec3 blue = mix(vec3(.052,.064,.24),vec3(.087,.225,.831),smoothstep(.03,.32,value));
            outColor.rgb = cover * mix(paper,blue,mix(tone,density,.24));
          }
        }
      `,
    });
    this.screen.add(new Mesh(new PlaneGeometry(2, 2), this.material));
  }

  resize(width: number, height: number, smooth = false) {
    this.target.setSize(width, height);
    this.material.uniforms.uTexel!.value.set(1 / width, 1 / height);
    // MSAA covers geometry, but the ink is drawn later. Smooth the finished lines on small screens.
    if (smooth) {
      this.composite ??= new WebGLRenderTarget(width, height, { depthBuffer: false });
      this.composite.setSize(width, height);
      this.fxaa.uniforms.resolution!.value.set(1 / width, 1 / height);
    } else if (this.composite) {
      this.composite.dispose();
      this.composite = null;
    }
    this.fxaa.uniforms.tDiffuse!.value = this.composite?.texture ?? null;
  }

  /** Fades the scene out between two points across the screen, to leave room for text. Dim stars stay. */
  set veil([from, to]: readonly [number, number]) {
    this.material.uniforms.uVeil!.value.set(from, to);
  }

  /** Line thickness in pixels. */
  set width(value: number) {
    this.material.uniforms.uWidth!.value = value;
  }

  render(renderer: WebGLRenderer, scene: Scene, camera: PerspectiveCamera | Camera) {
    renderer.setRenderTarget(this.target);
    renderer.clear();
    renderer.render(scene, camera);
    renderer.setRenderTarget(this.composite);
    renderer.render(this.screen, this.flat);
    if (this.composite) {
      renderer.setRenderTarget(null);
      this.screen.overrideMaterial = this.fxaa;
      renderer.render(this.screen, this.flat);
      this.screen.overrideMaterial = null;
    }
  }
}
