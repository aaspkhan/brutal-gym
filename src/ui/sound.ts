/** Small synthesised sound kit. Silent until the visitor switches it on. */
type Hit = 'flash' | 'letter' | 'clank' | 'pulse' | 'roar' | 'tick' | 'go' | 'rest' | 'done';

let ctx: AudioContext | null = null;
let out: GainNode | null = null;
let noise: AudioBuffer | null = null;
let on = false;
const listeners = new Set<(v: boolean) => void>();

function wake() {
  if (!ctx) {
    ctx = new AudioContext();
    const squash = ctx.createDynamicsCompressor();
    squash.threshold.value = -14;
    squash.ratio.value = 6;
    out = ctx.createGain();
    out.gain.value = 0.8;
    out.connect(squash).connect(ctx.destination);
    noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  if (ctx.state === 'suspended') void ctx.resume();
}

function env(peak: number, attack: number, decay: number, at = 0) {
  const g = ctx!.createGain(), t = ctx!.currentTime + at;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(Math.max(peak, 0.0002), t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
  g.connect(out!);
  return g;
}

function tone(type: OscillatorType, f0: number, f1: number, peak: number, decay: number, at = 0, attack = 0.004) {
  const o = ctx!.createOscillator(), t = ctx!.currentTime + at;
  o.type = type;
  o.frequency.setValueAtTime(f0, t);
  o.frequency.exponentialRampToValueAtTime(Math.max(f1, 1), t + decay);
  o.connect(env(peak, attack, decay, at));
  o.start(t);
  o.stop(t + attack + decay + 0.05);
}

function hiss(type: BiquadFilterType, f0: number, f1: number, q: number, peak: number, decay: number, at = 0, attack = 0.003) {
  const s = ctx!.createBufferSource(), b = ctx!.createBiquadFilter(), t = ctx!.currentTime + at;
  s.buffer = noise;
  s.loop = true;
  b.type = type;
  b.Q.value = q;
  b.frequency.setValueAtTime(f0, t);
  b.frequency.exponentialRampToValueAtTime(f1, t + decay);
  s.connect(b).connect(env(peak, attack, decay, at));
  s.start(t, Math.random());
  s.stop(t + attack + decay + 0.05);
}

const KIT: Record<Hit, (v: number) => void> = {
  // iron on concrete: sub drop, crack, grit
  letter: (v) => { tone('sine', 128, 36, 0.9 * v, 0.5); hiss('lowpass', 2600, 180, 0.7, 0.5 * v, 0.2); hiss('bandpass', 5200, 2400, 1.2, 0.12 * v, 0.07); },
  // two dumbbells meeting: inharmonic partials
  clank: (v) => { [523, 1187, 1874, 2719, 3921].forEach((f, i) => tone('triangle', f, f * 0.994, (0.2 / (i + 1)) * v, 0.9 - i * 0.14)); tone('sine', 150, 48, 0.6 * v, 0.3); hiss('highpass', 5200, 3000, 0.8, 0.16 * v, 0.06); },
  flash: (v) => { hiss('highpass', 3600, 900, 0.6, 0.22 * v, 0.16); hiss('lowpass', 420, 60, 0.5, 0.75 * v, 1.5, 0.07, 0.05); hiss('lowpass', 160, 45, 0.5, 0.5 * v, 1.9, 0.25, 0.1); },
  pulse: (v) => { tone('sine', 84, 27, 1.0 * v, 1.15); hiss('bandpass', 260, 1500, 0.8, 0.22 * v, 0.5, 0, 0.05); },
  roar: (v) => { tone('sine', 96, 30, 1.0 * v, 1.0); hiss('lowpass', 900, 90, 0.8, 0.6 * v, 1.0, 0, 0.04); },
  tick: () => tone('square', 880, 880, 0.10, 0.07),
  go: () => { tone('square', 1320, 1320, 0.16, 0.34); tone('sine', 660, 660, 0.2, 0.34); },
  rest: () => { tone('square', 660, 440, 0.14, 0.32); },
  done: () => { [660, 880, 1320].forEach((f, i) => tone('square', f, f, 0.14, 0.3, i * 0.16)); },
};

export const sound = {
  get on() { return on; },
  set(v: boolean) {
    on = v;
    if (v) wake();
    listeners.forEach((f) => f(v));
  },
  play(kind: Hit, strength = 1) { if (on && ctx) { wake(); KIT[kind](strength); } },
  /** The gym timer beeps even when page sounds are off: the visitor pressed Start. */
  beep(kind: 'tick' | 'go' | 'rest' | 'done') { wake(); KIT[kind](1); },
  subscribe(f: (v: boolean) => void) { listeners.add(f); return () => { listeners.delete(f); }; },
};

/** Vibrate only after a real touch, otherwise the browser complains. */
export const buzz = (p: number | number[]) => {
  if (navigator.userActivation?.hasBeenActive) navigator.vibrate?.(p);
};
