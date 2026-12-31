export const clamp = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
/** 0..1 progress of `t` between two moments. */
export const span = (t: number, from: number, to: number) => clamp((t - from) / (to - from));
export const smooth = (x: number) => x * x * (3 - 2 * x);
export const inQuad = (x: number) => x * x;
export const inCubic = (x: number) => x * x * x;
export const outCubic = (x: number) => 1 - Math.pow(1 - x, 3);
export const outExpo = (x: number) => (x >= 1 ? 1 : 1 - Math.pow(2, -10 * x));
export const inOutCubic = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
export const outBack = (x: number, s = 1.7) => 1 + (s + 1) * Math.pow(x - 1, 3) + s * Math.pow(x - 1, 2);
/** Frame-rate independent approach towards a target. */
export const damp = (cur: number, target: number, lambda: number, dt: number) =>
  lerp(cur, target, 1 - Math.exp(-lambda * dt));
/** Decaying hit: 1 at the moment of impact, fading out. */
export const hit = (t: number, at: number, decay = 9) => (t < at ? 0 : Math.exp(-(t - at) * decay));
