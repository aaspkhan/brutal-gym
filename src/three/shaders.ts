/**
 * All colours stay in display space on purpose: the logo is painted artwork,
 * so we light it like a print under moving lamps instead of a PBR surface.
 */

const DISSOLVE = /* glsl */ `
uniform sampler2D uNoise;
uniform float uDissolve;
// returns x: keep(0/1), y: burning-edge glow
vec2 dissolve(vec2 p) {
  if (uDissolve <= 0.001) return vec2(1.0, 0.0);
  float n = texture2D(uNoise, p * 1.9).r * 0.6 + texture2D(uNoise, p * 5.3 + 0.37).g * 0.4;
  float d = uDissolve * 1.25 - 0.1;
  float edge = smoothstep(d + 0.13, d, n) * step(d, n);
  return vec2(step(d, n), edge);
}`;

/* ------------------------------ extruded logo pieces --------------------- */

export const partVert = /* glsl */ `
varying vec2 vUv;
varying vec3 vN;
varying vec3 vP;
varying float vFront;
void main() {
  vUv = uv;
  vFront = step(0.9, normal.z);
  vN = normalize(normalMatrix * normal);
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vP = mv.xyz;
  gl_Position = projectionMatrix * mv;
}`;

export const partFrag = /* glsl */ `
precision highp float;
uniform sampler2D uMap;
uniform vec3 uKey;      // key light direction, view space
uniform float uLit;     // overall light on this piece
uniform float uFlash;   // lightning
uniform float uHit;     // impact heat, 1 -> 0
uniform float uSweep;   // travelling highlight, -1..2
uniform float uArc;     // ring draw-on, 0..1 (1 = complete)
uniform float uGlow;    // neon strength of the blue areas
uniform float uFade;
varying vec2 vUv;
varying vec3 vN;
varying vec3 vP;
varying float vFront;
${DISSOLVE}
float lum(vec3 c) { return dot(c, vec3(0.3, 0.59, 0.11)); }
void main() {
  vec2 c = vUv - 0.5;
  float arcEdge = 0.0;
  if (uArc < 0.999) {
    float a = abs(atan(c.x, -c.y)) / 3.14159265;
    if (a > uArc) discard;
    arcEdge = smoothstep(uArc - 0.09, uArc, a);
  }
  vec2 dis = dissolve(vUv);
  if (dis.x < 0.5) discard;

  vec3 tex = texture2D(uMap, vUv).rgb;
  float l = lum(tex);
  float blue = clamp((tex.b - tex.r) * 1.6, 0.0, 1.0);

  vec3 N = normalize(vN);
  if (vFront > 0.5) {
    vec2 e = vec2(1.4 / 1254.0, 0.0);
    float gx = lum(texture2D(uMap, vUv + e.xy).rgb) - lum(texture2D(uMap, vUv - e.xy).rgb);
    float gy = lum(texture2D(uMap, vUv + e.yx).rgb) - lum(texture2D(uMap, vUv - e.yx).rgb);
    N = normalize(N + vec3(-gx, -gy, 0.0) * 0.55);
  }
  vec3 V = normalize(-vP);
  vec3 H = normalize(uKey + V);
  float diff = max(dot(N, uKey), 0.0);
  float spec = pow(max(dot(N, H), 0.0), 26.0) * (0.25 + l) * (1.0 - 0.5 * blue);

  vec3 col;
  if (vFront > 0.5) {
    col = tex * (0.47 + 0.60 * diff) + vec3(0.75, 0.9, 1.0) * spec * 0.5;
    float band = c.x * 0.86 - c.y * 0.5 + 0.5;
    float s = exp(-pow((band - uSweep) * 9.0, 2.0));
    col += mix(vec3(0.9, 0.97, 1.0), vec3(0.2, 0.75, 1.0), blue) * s * (0.18 + 0.75 * l);
    col += vec3(0.0, 0.30, 1.0) * blue * uGlow * 0.14;
  } else {
    // cut sides: dark steel that catches the blue rim light
    float rim = pow(1.0 - abs(dot(N, V)), 1.5);
    col = tex * 0.16 + vec3(0.015, 0.03, 0.055);
    col += tex * diff * 0.3 + vec3(0.02, 0.32, 0.95) * rim * (0.22 + 0.5 * uGlow * blue);
  }
  float light = uLit + uFlash * (0.35 + 1.1 * diff);
  col *= light;
  col += mix(vec3(0.05, 0.45, 1.0), vec3(0.95, 0.99, 1.0), uHit) * uHit * (0.25 + 0.9 * l) * 1.1;
  col += vec3(0.25, 0.72, 1.0) * (arcEdge * 1.6 + dis.y * 1.9);
  gl_FragColor = vec4(col, uFade);
}`;

/* ------------------------------------ wolf ------------------------------- */

export const wolfVert = /* glsl */ `
uniform sampler2D uMaps;
uniform float uAmp;
uniform float uTime;
varying vec2 vUv;
varying vec3 vP;
varying float vDepth;
varying vec3 vTx;
varying vec3 vTy;
varying vec3 vTz;
void main() {
  vUv = uv;
  vTx = normalMatrix * vec3(1.0, 0.0, 0.0);
  vTy = normalMatrix * vec3(0.0, 1.0, 0.0);
  vTz = normalMatrix * vec3(0.0, 0.0, 1.0);
  float d = texture2D(uMaps, vec2(uv.x * 0.5, uv.y * 0.5)).r;
  vDepth = d;
  float low = smoothstep(0.17, 0.10, uv.y);       // tuck the chest behind the lettering
  float z = mix(d, min(d, 0.12), low) * uAmp;
  float breath = sin(uTime * 1.25) * 0.5 + 0.5;
  vec3 p = position;
  p.z += z * (1.0 + breath * 0.035);
  p.xy *= 1.0 + breath * 0.004 * (1.0 - d);
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  vP = mv.xyz;
  gl_Position = projectionMatrix * mv;
}`;

export const wolfFrag = /* glsl */ `
precision highp float;
uniform sampler2D uMap;
uniform sampler2D uMaps;   // quarters: nx | ny / depth | alpha
uniform sampler2D uEyes;
uniform vec3 uKey;
uniform vec3 uFlashDir;
uniform float uLit;
uniform float uRim;
uniform float uFlash;
uniform float uEye;
uniform float uLid;        // 0 open .. 1 shut
uniform float uSquint;
uniform float uFade;
uniform float uChest;      // 1 = melt the chest into the dark (no lettering in front)
varying vec2 vUv;
varying vec3 vP;
varying float vDepth;
varying vec3 vTx;
varying vec3 vTy;
varying vec3 vTz;
${DISSOLVE}

float lidAt(vec2 c, float side) {
  // iris boxes in crop space, tilted like the painted eye
  vec2 p = (vUv - c) * vec2(1.12, 1.0);
  float a = 0.36 * side;
  p = mat2(cos(a), -sin(a), sin(a), cos(a)) * p;
  float inside = smoothstep(1.35, 1.0, length(p / vec2(0.052, 0.036)));
  float top = mix(0.040, -0.030, clamp(uLid + uSquint * 0.38, 0.0, 1.0));
  float bot = mix(-0.040, -0.030, uLid) + uSquint * 0.010;
  float shut = max(smoothstep(top - 0.004, top + 0.003, p.y), smoothstep(bot + 0.004, bot - 0.003, p.y));
  return inside * shut;
}
void main() {
  float alpha = texture2D(uMaps, vec2(0.5 + vUv.x * 0.5, vUv.y * 0.5)).r;
  alpha *= mix(1.0, smoothstep(0.03, 0.25, vUv.y), uChest);
  if (alpha < 0.02) discard;
  vec2 dis = dissolve(vUv * 0.7 + 0.1);
  if (dis.x < 0.5) discard;

  vec3 tex = texture2D(uMap, vUv).rgb;
  vec2 n2 = vec2(texture2D(uMaps, vec2(vUv.x * 0.5, 0.5 + vUv.y * 0.5)).r,
                 texture2D(uMaps, vec2(0.5 + vUv.x * 0.5, 0.5 + vUv.y * 0.5)).r) * 2.0 - 1.0;
  vec3 No = vec3(n2, sqrt(max(0.05, 1.0 - dot(n2, n2))));
  vec3 N = normalize(vTx * No.x + vTy * No.y + vTz * No.z);
  float l = dot(tex, vec3(0.3, 0.59, 0.11));
  float blue = clamp((tex.b - tex.r) * 1.5, 0.0, 1.0);

  float diff = max(dot(N, uKey), 0.0);
  vec3 H = normalize(uKey + vec3(0.0, 0.0, 1.0));
  float spec = pow(max(dot(N, H), 0.0), 18.0);
  // the form shadow is what sells the relief: far side of the muzzle falls dark
  vec3 col = tex * (0.30 + 1.05 * diff) + tex * spec * 0.55;
  col *= uLit;
  col += tex * blue * uRim * vec3(0.75, 0.95, 1.05);

  float fd = max(dot(N, uFlashDir), 0.0);
  col += (tex * 1.25 + vec3(0.03, 0.06, 0.10)) * pow(fd, 1.4) * uFlash * 1.7;

  float eye = texture2D(uEyes, vUv).r;
  float lid = max(lidAt(vec2(0.3878, 0.5071), -1.0), lidAt(vec2(0.6116, 0.5071), 1.0));
  vec3 eyeCol = mix(vec3(0.02, 0.40, 1.0), vec3(0.65, 0.95, 1.0), smoothstep(0.35, 0.95, l));
  col += (tex * 0.8 + eyeCol * 0.75) * eye * uEye;
  col = mix(col, vec3(0.012, 0.018, 0.03) * (uLit + uFlash), lid);

  col += vec3(0.25, 0.72, 1.0) * dis.y * 1.8;
  gl_FragColor = vec4(col, alpha * uFade);
}`;

/* ------------------------------ glow sprites / fog ----------------------- */

export const flatVert = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;

export const glowFrag = /* glsl */ `
precision highp float;
uniform sampler2D uMap;
uniform float uPower;
varying vec2 vUv;
void main() { gl_FragColor = vec4(texture2D(uMap, vUv).rgb * uPower, 1.0); }`;

export const eyeGlowFrag = /* glsl */ `
precision highp float;
uniform float uPower;
varying vec2 vUv;
void main() {
  vec2 p = (vUv - 0.5) * 2.0;
  float r = length(p);
  float core = exp(-r * r * 9.0);
  float streak = exp(-abs(p.y) * 26.0) * exp(-abs(p.x) * 3.2) * 0.55;
  vec3 c = vec3(0.03, 0.36, 1.0) * core * 0.85 + vec3(0.35, 0.78, 1.0) * streak;
  gl_FragColor = vec4(c * uPower * smoothstep(1.0, 0.55, r), 1.0);
}`;

export const fogVert = /* glsl */ `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = vec4(position.xy, 0.9999, 1.0); }`;

export const fogFrag = /* glsl */ `
precision highp float;
uniform sampler2D uNoise;
uniform float uTime;
uniform float uFog;
uniform float uFlash;
uniform vec2 uCenter;   // logo centre, 0..1
uniform float uAspect;
uniform float uSize;
varying vec2 vUv;
void main() {
  vec2 p = vec2(vUv.x * uAspect, vUv.y);
  float a = texture2D(uNoise, p * 0.55 + vec2(uTime * 0.010, -uTime * 0.018)).r;
  float b = texture2D(uNoise, p * 1.15 + vec2(-uTime * 0.016, -uTime * 0.026) + a * 0.18).g;
  float d = texture2D(uNoise, p * 2.9 + vec2(uTime * 0.02, -uTime * 0.05) + b * 0.22).r;
  float smoke = smoothstep(0.34, 1.05, a * 0.55 + b * 0.45 + d * 0.22);
  vec2 q = (vUv - uCenter) * vec2(uAspect, 1.0) / uSize;
  float r = length(q);
  float halo = exp(-r * r * 2.1);
  vec3 col = vec3(0.006, 0.010, 0.017);
  col += vec3(0.010, 0.085, 0.26) * halo * uFog * (0.35 + smoke * 1.1);
  col += vec3(0.010, 0.040, 0.10) * smoke * uFog * 0.55 * smoothstep(1.0, 0.1, vUv.y);
  col += vec3(0.18, 0.42, 0.85) * uFlash * (0.10 + smoke * 0.42) * exp(-r * r * 0.7);
  // hide banding in the dark gradients
  col += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 255.0 * 1.6;
  gl_FragColor = vec4(col, 1.0);
}`;

export const waveFrag = /* glsl */ `
precision highp float;
uniform float uT;       // 0..1
uniform float uPower;
varying vec2 vUv;
void main() {
  float r = length(vUv - 0.5) * 2.0;
  float w = mix(0.05, 0.022, uT);
  float ring = exp(-pow((r - uT) / w, 2.0)) + exp(-pow((r - uT * 0.94) / (w * 4.0), 2.0)) * 0.22;
  gl_FragColor = vec4(vec3(0.10, 0.55, 1.0) * ring * (1.0 - uT) * smoothstep(0.05, 0.3, uT) * uPower, 1.0);
}`;

/* --------------------------------- particles ----------------------------- */

export const emberVert = /* glsl */ `
attribute vec4 aSeed;
uniform float uTime;
uniform float uScale;
uniform vec3 uBox;
uniform float uPull;     // scroll: embers rush upward
varying float vA;
varying float vHot;
void main() {
  float sp = mix(0.10, 0.42, aSeed.w);
  float y = fract(aSeed.y + uTime * sp * 0.11 + uPull * (0.4 + aSeed.z));
  float x = (aSeed.x - 0.5) * uBox.x + sin(uTime * (0.25 + aSeed.w * 0.5) + aSeed.z * 40.0) * 0.28;
  float z = (aSeed.z - 0.35) * uBox.z;
  vec4 mv = viewMatrix * vec4(x, (y - 0.5) * uBox.y, z, 1.0);
  vA = smoothstep(0.0, 0.12, y) * smoothstep(1.0, 0.45, y) * mix(0.85, 0.28, aSeed.x * aSeed.x) * (0.35 + 0.65 * abs(sin(uTime * (0.9 + aSeed.x * 2.4) + aSeed.y * 30.0)));
  vHot = step(0.90, aSeed.w);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = uScale * (mix(0.014, 0.075, aSeed.x * aSeed.x) + vHot * 0.05) / -mv.z;
}`;

export const emberFrag = /* glsl */ `
precision highp float;
uniform float uPower;
varying float vA;
varying float vHot;
void main() {
  vec2 q = (gl_PointCoord - 0.5) * vec2(mix(2.0, 5.2, vHot), 2.0);
  float r = length(q);
  float a = exp(-r * r * 4.5) * vA * uPower;
  if (a < 0.004) discard;
  gl_FragColor = vec4(mix(vec3(0.05, 0.42, 1.0), vec3(0.72, 0.92, 1.0), vHot) * a, 1.0);
}`;

export const sparkVert = /* glsl */ `
attribute vec3 aVel;
attribute vec3 aMeta;    // start time, life, size
uniform float uTime;
uniform float uScale;
varying float vA;
varying float vK;
void main() {
  float t = uTime - aMeta.x;
  float k = t / aMeta.y;
  vK = k;
  vA = (t < 0.0 || k > 1.0) ? 0.0 : pow(1.0 - k, 1.4);
  float drag = (1.0 - exp(-t * 2.6)) / 2.6;
  vec3 p = position + aVel * drag + vec3(0.0, -1.9, 0.0) * t * t * 0.5;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = vA > 0.0 ? projectionMatrix * mv : vec4(2.0, 2.0, 2.0, 1.0);
  gl_PointSize = uScale * aMeta.z * (1.0 - k * 0.6) / -mv.z;
}`;

export const sparkFrag = /* glsl */ `
precision highp float;
varying float vA;
varying float vK;
void main() {
  float r = length(gl_PointCoord - 0.5) * 2.0;
  float a = exp(-r * r * 4.0) * vA;
  gl_FragColor = vec4(mix(vec3(0.85, 0.97, 1.0), vec3(0.04, 0.38, 1.0), smoothstep(0.0, 0.5, vK)) * a * 1.35, 1.0);
}`;

export const boltFrag = /* glsl */ `
precision highp float;
uniform float uPower;
varying vec2 vUv;
void main() {
  float d = abs(vUv.x - 0.5) * 2.0;
  float core = smoothstep(0.24, 0.0, d);
  float halo = exp(-d * d * 7.0) * 0.5;
  gl_FragColor = vec4((vec3(0.8, 0.94, 1.0) * core + vec3(0.06, 0.40, 1.0) * halo) * uPower * smoothstep(0.0, 0.06, vUv.y), 1.0);
}`;
