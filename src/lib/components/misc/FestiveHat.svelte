<script lang="ts">
  import { getPreferences } from "$ctx";
  import { onAnimationFrame, onMount } from "svelte";
  import { prefersReducedMotion } from "svelte/motion";

  let { class: className = "" }: { class?: string } = $props();

  const preferences = getPreferences();
  const still = $derived(prefersReducedMotion.current || preferences.performanceMode);
  let canvas = $state<HTMLCanvasElement>();

  const VERTEX = `#version 300 es
void main() {
  vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}`;

  // The hat is built from smooth shapes (fur brim, a crown along a bending curve, a pom-pom), then sampled
  // on a coarse pixel grid so it reads as pixel art while the cloth bends smoothly underneath.
  const FRAGMENT = `#version 300 es
precision highp float;
uniform vec2 uRes;
uniform float uTime;
out vec4 outColor;

const vec2 GRID = vec2(18.0, 16.0);
const float ASPECT = 18.0 / 16.0;

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
vec2 bezier(vec2 a, vec2 b, vec2 c, float t) { float u = 1.0 - t; return u * u * a + 2.0 * u * t * b + t * t * c; }

// x: material (0 empty, 1 crown, 2 brim, 3 pom-pom), y: light level 0..1.
vec2 scene(vec2 cell) {
  vec2 q = (cell + 0.5) / GRID * vec2(ASPECT, 1.0);
  vec2 sun = normalize(vec2(-0.6, -0.8));
  float swing = sin(uTime * 1.7) * 0.8 + sin(uTime * 2.9 + 1.0) * 0.2;

  vec2 a = vec2(0.66, 0.60);
  vec2 b = vec2(0.60 + 0.05 * swing, -0.04);
  vec2 c = vec2(0.15 + 0.08 * swing, 0.63 - 0.025 * swing);

  // Pom-pom, in front of everything.
  float pomR = 0.11;
  vec2 pd = q - c;
  if (length(pd) < pomR) {
    float l = dot(pd / pomR, sun) * 0.5 + 0.5;
    return vec2(3.0, l - 0.15 * noise(q * 40.0));
  }

  // Fur brim, a tilted capsule with a fuzzy edge.
  vec2 s0 = vec2(0.36, 0.80), s1 = vec2(0.98, 0.62);
  float h = clamp(dot(q - s0, s1 - s0) / dot(s1 - s0, s1 - s0), 0.0, 1.0);
  vec2 bd = q - mix(s0, s1, h);
  float brimR = 0.125;
  if (length(bd) < brimR) {
    float l = dot(bd / brimR, sun) * 0.5 + 0.55;
    return vec2(2.0, l - 0.15 * noise(q * 38.0));
  }

  // Crown: distance to the bending spine, thinning toward the tip.
  float best = 1e9, bestT = 0.0;
  vec2 bestP = a;
  for (int i = 0; i <= 32; i++) {
    float t = float(i) / 32.0;
    vec2 sp = bezier(a, b, c, t);
    float d = length(q - sp);
    if (d < best) { best = d; bestT = t; bestP = sp; }
  }
  float w = mix(0.06, 0.31, pow(1.0 - bestT, 0.6));
  // The crown ends at the brim's centre line; red showing below the fur would break the illusion that the hat is worn.
  vec2 brimDir = s1 - s0;
  bool aboveBrim = brimDir.x * (q.y - s0.y) - brimDir.y * (q.x - s0.x) < 0.0;
  if (best < w && aboveBrim) {
    vec2 n = (q - bestP) / w;
    float l = dot(n, sun) * 0.45 + 0.55 - 0.25 * smoothstep(0.55, 0.85, q.y);
    return vec2(1.0, l);
  }
  return vec2(0.0);
}

vec3 band(vec3 c0, vec3 c1, vec3 c2, vec3 c3, float l) {
  float k = floor(clamp(l, 0.0, 0.999) * 4.0);
  return k < 1.0 ? c0 : k < 2.0 ? c1 : k < 3.0 ? c2 : c3;
}

void main() {
  vec2 cell = floor(vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y) / uRes * GRID);
  vec2 hit = scene(cell);
  float front = max(max(scene(cell + vec2(1, 0)).x, scene(cell - vec2(1, 0)).x), max(scene(cell + vec2(0, 1)).x, scene(cell - vec2(0, 1)).x));

  if (hit.x == 0.0) {
    outColor = front > 0.0 ? vec4(0.10, 0.10, 0.10, 1.0) : vec4(0.0);
    return;
  }
  vec3 col = hit.x == 1.0
    ? band(vec3(0.43, 0.06, 0.07), vec3(0.64, 0.09, 0.11), vec3(0.83, 0.16, 0.16), vec3(0.94, 0.38, 0.31), hit.y)
    : band(vec3(0.60, 0.63, 0.67), vec3(0.78, 0.80, 0.83), vec3(0.93, 0.94, 0.95), vec3(1.0), hit.y);
  // A pixel behind a nearer part gets a dark edge, so the brim and pom-pom stand out from the crown.
  if (front > hit.x) col *= 0.45;
  outColor = vec4(col, 1.0);
}`;

  onMount(() => {
    const el = canvas;
    const gl = el?.getContext("webgl2", { alpha: true, premultipliedAlpha: true, antialias: false });
    if (!el || !gl) return;

    const compile = (type: number, source: string) => {
      const shader = gl.createShader(type)!;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      return shader;
    };
    const program = gl.createProgram();
    gl.attachShader(program, compile(gl.VERTEX_SHADER, VERTEX));
    gl.attachShader(program, compile(gl.FRAGMENT_SHADER, FRAGMENT));
    gl.linkProgram(program);
    // A decoration: if the shader fails, show nothing rather than break the page.
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
    gl.useProgram(program);
    const uRes = gl.getUniformLocation(program, "uRes");
    const uTime = gl.getUniformLocation(program, "uTime");

    let visible = $state(true);
    const draw = (now: number) => {
      gl.viewport(0, 0, el.width, el.height);
      gl.uniform2f(uRes, el.width, el.height);
      gl.uniform1f(uTime, still ? 0 : now / 1000);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    // A still hat gets its only frame from the ResizeObserver's first callback.
    $effect(() => {
      if (visible && !still) onAnimationFrame(draw);
    });

    const resize = new ResizeObserver(() => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      el.width = Math.max(1, Math.round(el.clientWidth * dpr));
      el.height = Math.max(1, Math.round(el.clientHeight * dpr));
      draw(performance.now());
    });
    resize.observe(el);
    const intersection = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
    });
    intersection.observe(el);

    return () => {
      resize.disconnect();
      intersection.disconnect();
      gl.deleteProgram(program);
      gl.getExtension("WEBGL_lose_context")?.loseContext();
    };
  });
</script>

<canvas bind:this={canvas} aria-hidden="true" class={["pointer-events-none aspect-9/8", className]}></canvas>
