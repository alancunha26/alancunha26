import fragment from './skyline.frag?raw';

export function sky(canvas: HTMLCanvasElement, play: HTMLButtonElement) {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false });
  if (!gl) return;
  const program = gl.createProgram()!;
  const attach = (type: number, code: string) => {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, code);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS))
      throw new Error(gl.getShaderInfoLog(shader) ?? 'Could not compile sky');
    gl.attachShader(program, shader);
  };
  attach(
    gl.VERTEX_SHADER,
    `#version 300 es
    void main() {
      vec2 p = vec2(gl_VertexID << 1 & 2, gl_VertexID & 2);
      gl_Position = vec4(p*2.-1.,0.,1.);
    }`,
  );
  attach(gl.FRAGMENT_SHADER, fragment);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS))
    throw new Error(gl.getProgramInfoLog(program) ?? 'Could not link sky');
  gl.useProgram(program);
  const [viewport, cursor, tick, chapter] = ['viewport', 'cursor', 'tick', 'chapter'].map((name) =>
    gl.getUniformLocation(program, name)!,
  ) as [WebGLUniformLocation, WebGLUniformLocation, WebGLUniformLocation, WebGLUniformLocation];
  const chapters = [...document.querySelectorAll<HTMLElement>('[data-flight]')];
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  let playing = !calm.matches;
  let t = 0,
    frame = 0,
    last = 0,
    x = 0,
    y = 0;
  let stops: number[] = [];
  const draw = (now: number) => {
    const i = stops.findIndex((stop) => stop > scrollY);
    const pos =
      i < 0 ? stops.length - 1 : i === 0 ? 0 : i - 1 + (scrollY - stops[i - 1]!) / (stops[i]! - stops[i - 1]!);
    if (playing) t += Math.max(0, Math.min(0.06, (now - last) / 1000));
    last = now;
    const chapterPosition = (5 * pos) / (stops.length - 1);
    gl.uniform1f(chapter, playing ? chapterPosition : Math.round(chapterPosition));
    gl.uniform1f(tick, t);
    gl.uniform2f(cursor, x, y);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    if (playing && !document.hidden) frame = requestAnimationFrame(draw);
  };
  const start = () => {
    cancelAnimationFrame(frame);
    play.setAttribute('aria-pressed', String(!playing));
    play.title = (playing ? play.dataset.pause : play.dataset.play)!;
    draw(performance.now());
  };
  const measure = () => {
    const ratio = Math.min(devicePixelRatio, Math.sqrt(2600000 / (innerWidth * innerHeight)));
    canvas.width = innerWidth * ratio;
    canvas.height = innerHeight * ratio;
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(viewport, canvas.width, canvas.height);
    stops = chapters.map((el) => el.offsetTop);
    start();
  };
  play.hidden = false;
  measure();
  new ResizeObserver(measure).observe(document.body);
  window.addEventListener('resize', measure);
  document.addEventListener('visibilitychange', start);
  window.addEventListener(
    'scroll',
    () => {
      if (!playing) start();
    },
    { passive: true },
  );
  window.addEventListener('pointermove', (e) => {
    if (playing) {
      x = e.clientX / innerWidth - 0.5;
      y = 0.5 - e.clientY / innerHeight;
    }
  });
  play.addEventListener('click', () => {
    playing = !playing;
    start();
  });
  calm.addEventListener('change', () => {
    playing = !calm.matches;
    start();
  });
}
