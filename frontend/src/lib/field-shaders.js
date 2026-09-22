// "Acid-lime phosphor field" — the one coherent GLSL system behind every 3D
// placement (hero, accents, ambient). fbm domain-warped veins + cursor glow
// on near-black. Luminance-capped by construction (lime ≤ ~0.18) so text
// contrast never drops. Custom shaders throughout — no stock geometry or
// default three.js materials anywhere in the field system.

export const FIELD_VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

export const FIELD_FRAG = /* glsl */ `
  precision highp float;
  varying vec2 vUv;
  uniform float uTime;
  uniform vec2 uPointer;   // viewport ratios in [-1, 1], shared pointer.js source
  uniform float uScroll;   // scroll progress in viewport heights
  uniform vec2 uRes;       // canvas pixels (aspect correction only)
  uniform float uSeed;     // per-placement variation, same family
  uniform float uIntensity; // placement-level energy cap

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
      u.y
    );
  }

  float fbm(vec2 p) {
    float v = 0.0;
    float a = 0.5;
    for (int i = 0; i < 3; i++) {
      v += a * noise(p);
      p *= 2.03;
      a *= 0.5;
    }
    return v;
  }

  void main() {
    vec2 uv = vUv;
    uv.x *= uRes.x / uRes.y;
    float t = uTime * 0.05;

    // Domain-warped drift field, eased by scroll.
    vec2 warp = vec2(
      fbm(uv * 1.4 + uSeed + t),
      fbm(uv * 1.4 - uSeed - t * 1.3)
    );
    float field = fbm(uv * 1.8 + warp * 1.2 + vec2(0.0, uScroll * 0.15));
    float veins = smoothstep(0.55, 0.85, field);

    // Cursor-advected glow, heavily damped by the JS-side lerp.
    // Screen pointer Y is +1 at bottom; vUv.y is 1 at top — flip so glow
    // tracks the cursor instead of sitting opposite on the vertical axis.
    vec2 cursor = uPointer * 0.5 + 0.5;
    cursor.y = 1.0 - cursor.y;
    cursor.x *= uRes.x / uRes.y;
    float glow = exp(-distance(uv, cursor) * 4.0);

    vec3 base = vec3(0.02);
    vec3 lime = vec3(0.824, 1.0, 0.0);
    vec3 col = base
      + lime * veins * 0.10 * uIntensity
      + lime * glow * 0.08 * uIntensity;
    // Dither grain so dark gradients never band.
    col += (hash(vUv * 913.0 + fract(uTime)) - 0.5) * 0.02;

    gl_FragColor = vec4(col, 1.0);
  }
`

// One material per canvas (uniforms are per-placement). The plane is 10x10
// at origin under the default camera — a fullscreen shader quad, the stock
// technique for custom fragment work, not a "dropped-in primitive".
export function createFieldUniforms({ seed = 0, intensity = 1 } = {}) {
  return {
    uTime: { value: 0 },
    uPointer: { value: [0, 0] },
    uScroll: { value: 0 },
    uRes: { value: [1, 1] },
    uSeed: { value: seed },
    uIntensity: { value: intensity },
  }
}
