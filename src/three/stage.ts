import {
  AdditiveBlending, BufferAttribute, BufferGeometry, DataTexture, ExtrudeGeometry, Group, LinearFilter,
  LinearMipmapLinearFilter, Mesh, NoColorSpace, Path, PerspectiveCamera, PlaneGeometry, Points, RGBAFormat,
  RepeatWrapping, Scene, ShaderMaterial, Shape, Texture, TextureLoader, Vector2, Vector3, WebGLRenderer,
  type IUniform,
} from 'three';
import {
  boltFrag, emberFrag, emberVert, eyeGlowFrag, flatVert, fogFrag, fogVert, glowFrag, partFrag, partVert,
  sparkFrag, sparkVert, waveFrag, wolfFrag, wolfVert,
} from './shaders';
import { clamp, damp, hit, inCubic, inOutCubic, inQuad, lerp, outBack, outCubic, outExpo, smooth, span } from './ease';

/** Artwork is 1254 px square; it becomes a 4 x 4 unit object. */
const ART = 1254;
const K = 4 / ART;
const X = (px: number) => (px - ART / 2) * K;
const Y = (py: number) => (ART / 2 - py) * K;
const CAM_Z = 12;
const FOV = 28;

/** Intro beats, in seconds. */
export const BEAT = {
  lids: [0.2, 0.95], blink: 1.2, flashA: 1.62, flashB: 2.2,
  ring: [2.2, 3.15], shardL: 2.82, shardR: 2.94,
  letters: [3.22, 3.34, 3.46, 3.58, 3.7, 3.86],
  bar: 4.06, fitness: 4.12, dumb: 4.46, low: [4.4, 5.0], unisex: 4.72, pulse: 4.98,
  settle: [5.35, 6.55], ui: 6.25, end: 6.75,
} as const;

type Contour = { o: number[]; h: number[][] };
type PartData = { id: string; base?: Contour[]; face: Contour[] };
type Rect = { cx: number; cy: number; size: number };
type U = Record<string, IUniform>;
export type ImpactKind = 'flash' | 'letter' | 'clank' | 'pulse' | 'roar';

export interface StageOptions {
  canvas: HTMLCanvasElement;
  lite: boolean;
  reduced: boolean;
  onImpact?: (kind: ImpactKind, strength: number) => void;
  onUi?: () => void;
  onDone?: () => void;
}

interface Piece { mesh: Group; home: Vector3; u: U; burst: Vector3; spin: Vector3 }

function noiseTexture() {
  const n = 128;
  const data = new Uint8Array(n * n * 4);
  const lattice = (size: number) => Float32Array.from({ length: size * size }, () => Math.random());
  for (let c = 0; c < 2; c++) {
    const oct = [4, 8, 16, 32].map((s) => ({ s, g: lattice(s) }));
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
      let v = 0, amp = 0.5, sum = 0;
      for (const { s, g } of oct) {
        const fx = (x / n) * s, fy = (y / n) * s;
        const x0 = Math.floor(fx), y0 = Math.floor(fy);
        const tx = smooth(fx - x0), ty = smooth(fy - y0);
        const at = (i: number, j: number) => g[(j % s) * s + (i % s)];
        v += amp * lerp(lerp(at(x0, y0), at(x0 + 1, y0), tx), lerp(at(x0, y0 + 1), at(x0 + 1, y0 + 1), tx), ty);
        sum += amp;
        amp *= 0.55;
      }
      data[(y * n + x) * 4 + c] = clamp((v / sum - 0.5) * 1.9 + 0.5) * 255;
    }
  }
  const t = new DataTexture(data, n, n, RGBAFormat);
  t.wrapS = t.wrapT = RepeatWrapping;
  t.magFilter = LinearFilter;
  t.minFilter = LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.needsUpdate = true;
  return t;
}

const planarUV = {
  generateTopUV: (_g: ExtrudeGeometry, v: number[], a: number, b: number, c: number) =>
    [a, b, c].map((i) => new Vector2(v[i * 3] / 4 + 0.5, v[i * 3 + 1] / 4 + 0.5)),
  generateSideWallUV: (_g: ExtrudeGeometry, v: number[], a: number, b: number, c: number, d: number) =>
    [a, b, c, d].map((i) => new Vector2(v[i * 3] / 4 + 0.5, v[i * 3 + 1] / 4 + 0.5)),
};

function extrude(contours: Contour[], depth: number, z: number) {
  const shapes = contours.map((c) => {
    const pts = (a: number[]) => {
      const out: Vector2[] = [];
      for (let i = 0; i < a.length; i += 2) out.push(new Vector2(X(a[i]), Y(a[i + 1])));
      return out;
    };
    const s = new Shape(pts(c.o));
    s.holes.push(...c.h.map((h) => new Path(pts(h))));
    return s;
  });
  const g = new ExtrudeGeometry(shapes, { depth, bevelEnabled: false, UVGenerator: planarUV });
  g.translate(0, 0, z);
  return g;
}

function centreOf(geos: BufferGeometry[]) {
  const lo = new Vector3(1e9, 1e9, 0), hi = new Vector3(-1e9, -1e9, 0);
  for (const g of geos) {
    g.computeBoundingBox();
    lo.min(g.boundingBox!.min);
    hi.max(g.boundingBox!.max);
  }
  return new Vector3((lo.x + hi.x) / 2, (lo.y + hi.y) / 2, 0);
}

export class WolfStage {
  private renderer: WebGLRenderer;
  private scene = new Scene();
  private camera = new PerspectiveCamera(FOV, 1, 0.1, 60);
  private root = new Group();
  private logo = new Group();
  private wolf = new Group();
  private shared: U;
  private wolfU!: U;
  private fogU!: U;
  private glowU: U[] = [];
  private eyeGlowU: U = { uPower: { value: 0 } };
  private waveU: U = { uT: { value: 0 }, uPower: { value: 0 } };
  private boltU: U = { uPower: { value: 0 } };
  private emberU!: U;
  private sparkU: U = { uTime: { value: 0 }, uScale: { value: 1 } };
  private bolts: Mesh[] = [];
  private wave!: Mesh;
  private pieces = new Map<string, Piece>();
  private letters: Piece[] = [];
  private fitness: Piece[] = [];
  private sparks!: Points;
  private sparkCursor = 0;
  private edge: Record<string, number[]> = {};

  private w = 1; private h = 1; private dpr = 1; private upp = 1;
  private slot: Rect = { cx: 0, cy: 0, size: 300 };
  private raf = 0; private last = 0; private clock = 0;
  private intro = -1;               // intro time, -1 = settled
  private introAt = 0;
  private fired = new Set<string>();
  private running = false; private loaded = false; private uiSent = false; private doneSent = false;
  private px = 0; private py = 0; private tx = 0; private ty = 0;
  private drag = 0; private dragV = 0;
  private scroll = 0; private scrollS = 0;
  private roarAt = -99; private sweepAt = 0; private blinkAt = 4;
  private slow = 0;
  frozen = false;

  constructor(private o: StageOptions) {
    this.renderer = new WebGLRenderer({ canvas: o.canvas, antialias: true, powerPreference: 'high-performance', alpha: false, stencil: false });
    this.renderer.setClearColor(0x05070a, 1);
    this.camera.position.z = CAM_Z;
    this.shared = {
      uNoise: { value: noiseTexture() },
      uDissolve: { value: 0 },
      uKey: { value: new Vector3(-0.4, 0.5, 0.75).normalize() },
      uFlash: { value: 0 },
      uSweep: { value: -1 },
      uFade: { value: 1 },
    };
    this.scene.add(this.root);
    this.root.add(this.logo);
    this.logo.add(this.wolf);
  }

  async load(base = '/3d/') {
    const loader = new TextureLoader();
    const tex = async (n: string) => {
      const t: Texture = await loader.loadAsync(base + n);
      t.colorSpace = NoColorSpace;
      t.anisotropy = 4;
      return t;
    };
    const [data, logo, wolf, maps, eyes, glow] = await Promise.all([
      fetch(base + 'logo-parts.json').then((r) => r.json() as Promise<{ parts: PartData[] }>),
      tex('logo.webp'), tex('wolf.webp'), tex('wolf-maps.webp'), tex('wolf-eyes.webp'), tex('logo-glow.webp'),
    ]);
    maps.generateMipmaps = false;
    maps.minFilter = LinearFilter;
    this.buildFog();
    this.buildGlow(glow);
    this.buildWolf(wolf, maps, eyes);
    this.buildParts(data.parts, logo);
    this.buildParticles();
    this.loaded = true;
    this.resize();
    this.renderer.compile(this.scene, this.camera);
  }

  /* ------------------------------------------------------------ build */

  private buildFog() {
    this.fogU = {
      uNoise: this.shared.uNoise, uTime: { value: 0 }, uFog: { value: 0 }, uFlash: this.shared.uFlash,
      uCenter: { value: new Vector2(0.5, 0.5) }, uAspect: { value: 1 }, uSize: { value: 0.6 },
    };
    const m = new Mesh(new PlaneGeometry(2, 2), new ShaderMaterial({ vertexShader: fogVert, fragmentShader: fogFrag, uniforms: this.fogU, depthTest: false, depthWrite: false }));
    m.frustumCulled = false;
    m.renderOrder = -20;
    this.scene.add(m);
  }

  private add(frag: string, uniforms: U, w: number, h: number, order: number, depthTest = false) {
    const m = new Mesh(new PlaneGeometry(w, h), new ShaderMaterial({
      vertexShader: flatVert, fragmentShader: frag, uniforms, transparent: true, depthWrite: false, depthTest, blending: AdditiveBlending,
    }));
    m.renderOrder = order;
    return m;
  }

  private buildGlow(map: Texture) {
    const s = (ART + 400) * K;
    for (const [z, order] of [[-0.6, -9], [0.55, 6]] as const) {
      const u: U = { uMap: { value: map }, uPower: { value: 0 } };
      const m = this.add(glowFrag, u, s, s, order);
      m.position.z = z;
      this.logo.add(m);
      this.glowU.push(u);
    }
    for (const x of [539, 714.5]) {
      const m = this.add(eyeGlowFrag, this.eyeGlowU, 0.95, 0.62, 7);
      m.position.set(X(x), Y(345), 0.55);
      this.wolf.add(m);
    }
    this.wave = this.add(waveFrag, this.waveU, 13, 13, -6);
    this.wave.position.z = -0.8;
    this.logo.add(this.wave);
    let seed = 11;
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (const [x0, x1] of [[-3.1, -1.7], [2.9, 1.9], [-1.0, -2.5]]) {
      const g = this.boltGeometry(x0, x1, rnd);
      const m = new Mesh(g, new ShaderMaterial({ vertexShader: flatVert, fragmentShader: boltFrag, uniforms: this.boltU, transparent: true, depthWrite: false, depthTest: false, blending: AdditiveBlending }));
      m.renderOrder = -7;
      m.position.z = -1.4;
      m.visible = false;
      this.logo.add(m);
      this.bolts.push(m);
    }
  }

  private boltGeometry(x0: number, x1: number, rnd: () => number) {
    const pos: number[] = [], uv: number[] = [], idx: number[] = [];
    const path = (a: Vector2, b: Vector2, wide: number, depth: number) => {
      let pts = [a, b];
      for (let it = 0, amp = a.distanceTo(b) * 0.16; it < 6; it++, amp *= 0.54) {
        const next = [pts[0]];
        for (let i = 1; i < pts.length; i++) {
          const m = pts[i - 1].clone().lerp(pts[i], 0.35 + rnd() * 0.3);
          m.x += (rnd() - 0.5) * 2 * amp;
          m.y += (rnd() - 0.5) * 0.7 * amp;
          next.push(m, pts[i]);
        }
        pts = next;
      }
      const start = pos.length / 3;
      pts.forEach((p, i) => {
        const q = pts[Math.min(i + 1, pts.length - 1)], r = pts[Math.max(i - 1, 0)];
        const d = q.clone().sub(r).normalize();
        const w = wide * (1 - (i / pts.length) * 0.65);
        pos.push(p.x - d.y * w, p.y + d.x * w, 0, p.x + d.y * w, p.y - d.x * w, 0);
        const v = 1 - i / (pts.length - 1);
        uv.push(0, v, 1, v);
        if (i) { const s = start + i * 2; idx.push(s - 2, s - 1, s, s - 1, s + 1, s); }
      });
      if (depth > 0) for (let k = 0; k < 3; k++) {
        const p = pts[Math.floor(pts.length * (0.2 + rnd() * 0.5))];
        path(p, new Vector2(p.x + (rnd() - 0.5) * 2.6, p.y - 0.8 - rnd() * 1.6), wide * 0.45, depth - 1);
      }
    };
    path(new Vector2(x0, 4.4), new Vector2(x1, -2.4), 0.17, 1);
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array(pos), 3));
    g.setAttribute('uv', new BufferAttribute(new Float32Array(uv), 2));
    g.setIndex(idx);
    return g;
  }

  private buildWolf(map: Texture, maps: Texture, eyes: Texture) {
    const [x0, y0, x1, y1] = [235, 0, 1019, 700];
    this.wolfU = {
      uMap: { value: map }, uMaps: { value: maps }, uEyes: { value: eyes }, uTime: { value: 0 }, uAmp: { value: 0.95 },
      uKey: this.shared.uKey, uFlash: this.shared.uFlash, uFlashDir: { value: new Vector3(-0.85, 0.35, 0.3).normalize() },
      uLit: { value: 0 }, uRim: { value: 0 }, uEye: { value: 0 }, uLid: { value: 1 }, uSquint: { value: 0 }, uChest: { value: 1 },
      uNoise: this.shared.uNoise, uDissolve: { value: 0 }, uFade: { value: 1 },
    };
    const seg = this.o.lite ? [88, 78] : [150, 134];
    const g = new PlaneGeometry((x1 - x0) * K, (y1 - y0) * K, seg[0], seg[1]);
    const m = new Mesh(g, new ShaderMaterial({ vertexShader: wolfVert, fragmentShader: wolfFrag, uniforms: this.wolfU, transparent: true }));
    m.position.set((X(x0) + X(x1)) / 2, (Y(y0) + Y(y1)) / 2, -0.1);
    m.frustumCulled = false;
    this.wolf.add(m);
  }

  private piece(id: string, geos: BufferGeometry[], z: number, map: IUniform, burst: Vector3, spin: Vector3): Piece {
    const c = centreOf(geos);
    const u: U = {
      uMap: map, uKey: this.shared.uKey, uFlash: this.shared.uFlash, uSweep: this.shared.uSweep, uNoise: this.shared.uNoise,
      uDissolve: this.shared.uDissolve, uFade: this.shared.uFade,
      uLit: { value: 0 }, uHit: { value: 0 }, uArc: { value: 1 }, uGlow: { value: 1 },
    };
    const mat = new ShaderMaterial({ vertexShader: partVert, fragmentShader: partFrag, uniforms: u });
    const group = new Group();
    for (const g of geos) {
      g.translate(-c.x, -c.y, 0);
      group.add(new Mesh(g, mat));
    }
    const home = new Vector3(c.x, c.y, z);
    group.position.copy(home);
    this.logo.add(group);
    const p: Piece = { mesh: group, home, u, burst, spin };
    this.pieces.set(id, p);
    return p;
  }

  private buildParts(parts: PartData[], logo: Texture) {
    const map: IUniform = { value: logo };
    const get = (id: string) => parts.find((p) => p.id === id)!;
    const v = (x: number, y: number, z: number) => new Vector3(x, y, z);
    this.piece('ring', [extrude(get('ring').face, 0.1, 0)], -0.42, map, v(0, 0.3, -2.5), v(0, 0, 0.5));
    this.piece('low', [extrude(get('low').face, 0.12, 0)], 0.02, map, v(0, -2.6, -0.5), v(0.8, 0, 0));
    for (const [id, s] of [['shardL', -1], ['shardR', 1]] as const) {
      const d = get(id);
      this.piece(id, [extrude(d.base!, 0.08, 0), extrude(d.face, 0.07, 0.08)], -0.06, map, v(2.8 * s, 1.0, 1.0), v(0.4, 0.9 * s, 0.5 * s));
    }
    'BRUTAL'.split('').forEach((id, i) => {
      const d = get(id);
      const f = (i - 2.5) / 2.5;
      const p = this.piece(id, [extrude(d.base!, 0.12, 0), extrude(d.face, 0.11, 0.12)], 0.24, map,
        v(f * 3.2, -0.5 + Math.abs(f) * 0.9, 3.4 - Math.abs(f)), v(0.9 - i * 0.2, f * 1.3, -f * 0.7));
      this.letters.push(p);
      this.edge[id] = d.base!.flatMap((c) => c.o);
    });
    this.piece('bar', [extrude(get('bar').face, 0.06, 0)], 0.2, map, v(0, -1.4, 0.6), v(0.6, 0, 0));
    get('fitness').face.slice().sort((a, b) => Math.min(...a.o.filter((_, i) => i % 2 === 0)) - Math.min(...b.o.filter((_, i) => i % 2 === 0)))
      .forEach((c, i) => {
        const f = (i - 3) / 3;
        this.fitness.push(this.piece('f' + i, [extrude([c], 0.13, 0)], 0.24, map, v(f * 2.2, -1.9, 1.5), v(-0.8, f, f * 0.6)));
      });
    this.piece('unisex', [extrude(get('unisex').face, 0.06, 0)], 0.27, map, v(0, -2.2, 1.0), v(0.7, 0, 0));
    for (const [id, s] of [['dumbL', -1], ['dumbR', 1]] as const) {
      const cs = get(id).face;
      const mid = (c: Contour) => c.o.filter((_, i) => i % 2 === 0).reduce((a, b) => a + b, 0) / (c.o.length / 2);
      // inner plates sit closest to the viewer, like in the painting
      const geos = cs.map((c) => extrude([c], 0.26, 0.10 - Math.abs(mid(c) - (s < 0 ? 250 : 1004)) * K * 0.28));
      this.piece(id, geos, 0.08, map, v(3.0 * s, -0.8, 1.4), v(0, 0.8 * s, -1.4 * s));
      this.edge[id] = cs.flatMap((c) => c.o);
    }
  }

  private buildParticles() {
    const n = this.o.lite ? 150 : 340;
    const seed = new Float32Array(n * 4).map(() => Math.random());
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(new Float32Array(n * 3), 3));
    g.setAttribute('aSeed', new BufferAttribute(seed, 4));
    this.emberU = { uTime: { value: 0 }, uScale: this.sparkU.uScale, uBox: { value: new Vector3(12, 7, 6) }, uPull: { value: 0 }, uPower: { value: 0 } };
    const pts = new Points(g, new ShaderMaterial({ vertexShader: emberVert, fragmentShader: emberFrag, uniforms: this.emberU, transparent: true, depthWrite: false, blending: AdditiveBlending }));
    pts.frustumCulled = false;
    pts.renderOrder = 8;
    this.scene.add(pts);

    const m = this.o.lite ? 420 : 900;
    const s = new BufferGeometry();
    s.setAttribute('position', new BufferAttribute(new Float32Array(m * 3), 3));
    s.setAttribute('aVel', new BufferAttribute(new Float32Array(m * 3), 3));
    s.setAttribute('aMeta', new BufferAttribute(new Float32Array(m * 3).fill(-100), 3));
    this.sparks = new Points(s, new ShaderMaterial({ vertexShader: sparkVert, fragmentShader: sparkFrag, uniforms: this.sparkU, transparent: true, depthWrite: false, blending: AdditiveBlending }));
    this.sparks.frustumCulled = false;
    this.sparks.renderOrder = 9;
    this.logo.add(this.sparks);
  }

  /** Throw `n` sparks from a set of outline points (px pairs) or from the centre. */
  private burst(from: number[] | null, n: number, at: number, power: number, z = 0.45) {
    const g = this.sparks.geometry;
    const p = g.attributes.position as BufferAttribute, v = g.attributes.aVel as BufferAttribute, m = g.attributes.aMeta as BufferAttribute;
    for (let i = 0; i < n; i++) {
      const j = this.sparkCursor++ % p.count;
      const a = Math.random() * Math.PI * 2;
      if (from) {
        const k = Math.floor(Math.random() * (from.length / 2)) * 2;
        p.setXYZ(j, X(from[k]), Y(from[k + 1]), z);
      } else p.setXYZ(j, Math.cos(a) * 1.9, Math.sin(a) * 1.9, z * 0.4);
      const s = power * (0.35 + Math.random() * 1.15);
      v.setXYZ(j, Math.cos(a) * s, Math.sin(a) * s * 0.9 + power * 0.28, (Math.random() - 0.15) * s * 0.9);
      m.setXYZ(j, at, 0.45 + Math.random() * 0.75, 0.022 + Math.random() * 0.05);
    }
    p.needsUpdate = v.needsUpdate = m.needsUpdate = true;
  }

  /* ------------------------------------------------------------ public */

  setSlot(r: Rect) { this.slot = r; }
  setPointer(x: number, y: number) { this.tx = clamp(x, -1, 1); this.ty = clamp(y, -1, 1); }
  setScroll(p: number) { this.scroll = clamp(p); }
  spin(dx: number) { this.dragV = clamp(this.dragV + dx * 0.0042, -0.12, 0.12); }

  resize(w = this.o.canvas.clientWidth, h = this.o.canvas.clientHeight) {
    if (!w || !h) return;
    this.w = w; this.h = h;
    const cap = this.o.lite ? 1.6 : 2;
    this.dpr = Math.max(1, Math.min(window.devicePixelRatio || 1, cap) - this.slow * 0.35);
    this.renderer.setPixelRatio(this.dpr);
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.upp = (2 * Math.tan((FOV * Math.PI) / 360) * CAM_Z) / h;
    this.sparkU.uScale.value = (h * this.dpr) / (2 * Math.tan((FOV * Math.PI) / 360));
    if (this.fogU) this.fogU.uAspect.value = w / h;
    if (this.emberU) (this.emberU.uBox.value as Vector3).set(Math.max(5, w * this.upp * 1.25), h * this.upp * 1.15, 6);
    if (this.loaded && !this.running) this.frame(0);
  }

  /** Run the opening, optionally from a later beat (used for the short version). */
  play(from = 0) {
    this.intro = from;
    this.introAt = this.clock - from;
    this.fired.clear();
    this.uiSent = this.doneSent = false;
    const at = (t: number) => this.introAt + t;
    const k = this.o.lite ? 0.55 : 1;
    'BRUTAL'.split('').forEach((id, i) => this.burst(this.edge[id], Math.round(64 * k), at(BEAT.letters[i]), 3.4));
    for (const id of ['dumbL', 'dumbR']) this.burst(this.edge[id], Math.round(60 * k), at(BEAT.dumb), 3.0);
    this.burst(null, Math.round(170 * k), at(BEAT.pulse), 4.4);
    this.start();
  }

  /** Jump to the assembled logo sliding into place. */
  skip() {
    if (this.intro >= 0 && this.intro < BEAT.settle[0]) {
      const d = BEAT.settle[0] - this.intro;
      this.introAt -= d;
      this.intro = BEAT.settle[0];
    }
  }

  settle() {
    this.intro = -1;
    this.sendUi();
    this.sendDone();
    if (this.o.reduced) this.frame(0); else this.start();
  }

  /** Render one exact intro moment (used for visual checks). */
  seek(t: number) {
    this.frozen = true;
    this.stop();
    if (this.intro < 0) this.play();
    this.stop();
    this.clock = this.introAt + t;
    this.intro = t;
    this.draw(0.0001);
  }

  roar() {
    if (this.intro >= 0) return;
    this.roarAt = this.clock;
    this.burst(null, this.o.lite ? 90 : 190, this.clock, 4.6);
    this.o.onImpact?.('roar', 1);
  }

  start() {
    if (this.running || !this.loaded || this.frozen) return;
    this.running = true;
    this.last = performance.now();
    const loop = (now: number) => {
      if (!this.running) return;
      this.raf = requestAnimationFrame(loop);
      const raw = Math.max(0, (now - this.last) / 1000);   // the first frame can be stamped before start()
      this.last = now;
      this.watch(raw);
      this.frame(Math.min(raw, 0.05));
    };
    this.raf = requestAnimationFrame(loop);
  }

  stop() { this.running = false; cancelAnimationFrame(this.raf); }

  dispose() {
    this.stop();
    this.scene.traverse((o) => {
      const m = o as Mesh;
      m.geometry?.dispose();
      (m.material as ShaderMaterial | undefined)?.dispose?.();
    });
    this.renderer.dispose();
  }

  /** Drop resolution when a phone cannot keep up. */
  private lagging = 0;
  private watch(dt: number) {
    if (dt > 0.2) return;
    this.lagging = dt > 0.026 ? this.lagging + 1 : Math.max(0, this.lagging - 0.5);
    if (this.lagging > 40 && this.slow < 2) { this.slow++; this.lagging = 0; this.resize(this.w, this.h); }
  }

  private frame(dt: number) {
    if (!this.loaded) return;
    this.clock += dt;
    if (this.intro >= 0) this.intro = this.clock - this.introAt;
    this.draw(dt);
  }

  private sendUi() { if (!this.uiSent) { this.uiSent = true; this.o.onUi?.(); } }
  private sendDone() { if (!this.doneSent) { this.doneSent = true; this.o.onDone?.(); } }
  private once(key: string, t: number, at: number, kind: ImpactKind, strength: number) {
    if (t >= at && !this.fired.has(key)) { this.fired.add(key); if (t - at < 0.25) this.o.onImpact?.(kind, strength); }
  }

  /* ------------------------------------------------------------- frame */

  private draw(dt: number) {
    const time = this.clock;
    const live = this.intro < 0;
    const t = live ? 99 : this.intro;
    const calm = this.o.reduced;

    // pointer, drag and scroll follow with weight
    this.px = damp(this.px, this.tx, 5, dt);
    this.py = damp(this.py, this.ty, 5, dt);
    this.scrollS = damp(this.scrollS, this.scroll, 9, dt);
    this.drag += this.dragV;
    this.dragV *= Math.exp(-dt * 6);
    this.drag = damp(this.drag, 0, 2.2, dt);
    const sc = this.scrollS;

    /* ---- where the logo sits ---- */
    const settle = inOutCubic(span(t, BEAT.settle[0], BEAT.settle[1]));
    const size0 = Math.min(this.w * 0.95, this.h * 0.9);
    const cx = lerp(this.w / 2, this.slot.cx, settle), cy = lerp(this.h / 2, this.slot.cy, settle);
    const size = lerp(size0, this.slot.size, settle);
    // start tight on the eyes, then pull back just before the first letter lands
    const tight = (this.w < this.h ? 2.35 : 1.8) + span(t, 0, 2.4) * 0.22;
    const pull = inOutCubic(span(t, 2.35, 3.2));
    const zoom = lerp(tight, 1, pull);
    const s = ((size * this.upp) / 4) * zoom;
    this.root.scale.setScalar(s);
    this.root.position.set((cx - this.w / 2) * this.upp, (this.h / 2 - cy) * this.upp - Y(330) * s * (1 - pull), 0);
    if (live && !calm) this.root.position.y += Math.sin(time * 0.7) * 0.03 * s;
    (this.fogU.uCenter.value as Vector2).set(cx / this.w, 1 - cy / this.h);
    this.fogU.uSize.value = ((size * zoom) / this.h) * 0.72;

    /* ---- shake ---- */
    let shake = 0;
    BEAT.letters.forEach((a) => (shake += hit(t, a, 12) * 0.075));
    shake += hit(t, BEAT.dumb, 9) * 0.09 + hit(t, BEAT.pulse, 7) * 0.06 + hit(t, BEAT.flashB, 7) * 0.03;
    const roar = time - this.roarAt;
    const roaring = roar < 2.2 ? Math.exp(-roar * 2.1) * smooth(span(roar, 0, 0.12)) : 0;
    shake += roaring * 0.075;
    this.camera.position.set(Math.sin(time * 71) * shake, Math.sin(time * 93 + 2) * shake, CAM_Z);
    this.camera.rotation.z = Math.sin(time * 57) * shake * 0.05;

    /* ---- tilt ---- */
    const free = live ? 1 : settle;
    const idle = calm ? 0 : 1;
    const ry = (this.px * 0.30 + Math.sin(time * 0.45) * 0.10 * idle) * free + this.drag;
    const rx = (this.py * 0.16 + Math.sin(time * 0.37 + 1) * 0.035 * idle) * free;
    this.logo.rotation.set(rx, ry, 0);
    const entry = 1 - outCubic(span(t, BEAT.flashB, 3.3));
    this.wolf.rotation.set(rx * 0.45 - entry * 0.10 - roaring * 0.10, ry * 0.55, 0);
    this.wolf.position.z = -entry * 1.4 + roaring * 0.55 + sc * 0.2;
    this.wolf.scale.setScalar(1 + roaring * 0.05);

    /* ---- light ---- */
    (this.shared.uKey.value as Vector3).set(-0.42 + this.px * 0.9, 0.52 - this.py * 0.6, 0.72).normalize();
    let flash = 0;
    if (!live) {
      const f = (a: number, d: number) => (t < a ? 0 : Math.exp(-(t - a) * d));
      flash = f(BEAT.flashA, 20) * 0.9 + f(BEAT.flashA + 0.13, 14) * 0.7 + f(BEAT.flashB, 9) * 1.15 + f(BEAT.flashB + 0.1, 16) * 0.6;
      (this.wolfU.uFlashDir.value as Vector3).set(t < BEAT.flashB - 0.05 ? -0.88 : 0.86, 0.38, 0.3).normalize();
    }
    flash += roaring * 0.35;
    this.shared.uFlash.value = flash;
    this.boltU.uPower.value = Math.min(1.3, flash * 1.5);
    this.bolts.forEach((b, i) => (b.visible = !live && flash > 0.14 && (t < BEAT.flashB - 0.05 ? i === 0 : i > 0)));

    const wolfLit = smooth(span(t, BEAT.flashB + 0.1, 3.4));
    const bump = BEAT.letters.reduce((a, b) => a + hit(t, b, 10), 0) * 0.16;
    const wake = live ? 1 : wolfLit;
    this.wolfU.uChest.value = Math.max(1 - span(t, 3.2, 3.7), smooth(span(sc, 0, 0.35)));
    const dark = 1 - smooth(clamp(sc * 1.35)) * 0.86;
    this.wolfU.uTime.value = calm ? 0 : time;
    this.wolfU.uLit.value = (wolfLit * 0.96 + bump + roaring * 0.25) * dark;
    this.wolfU.uRim.value = (smooth(span(t, BEAT.flashB, 3.0)) * 0.42 + bump * 0.6 + roaring * 0.7) * dark;

    // eyes: open in the dark, blink, then lock on
    const lids = 1 - smooth(span(t, BEAT.lids[0], BEAT.lids[1]));
    const blinkIntro = Math.max(0, 1 - Math.abs(t - BEAT.blink) / 0.085);
    let blink = 0;
    if (live && !calm) {
      if (time > this.blinkAt + 0.2) this.blinkAt = time + 2.6 + Math.random() * 4.2;
      blink = Math.max(0, 1 - Math.abs(time - this.blinkAt) / 0.09);
    }
    this.wolfU.uLid.value = clamp(Math.max(lids, blinkIntro, blink * (1 - roaring), smooth(span(sc, 0.72, 0.95))));
    this.wolfU.uSquint.value = lerp(0, 0.75, smooth(span(t, 1.3, 1.6))) * (1 - span(t, 3.0, 3.6) * 0.65) - roaring * 0.4;
    const open = 1 - this.wolfU.uLid.value;
    const pulse = calm ? 0 : Math.sin(time * 1.7) * 0.08;
    this.wolfU.uEye.value = open * (0.9 + pulse + roaring * 1.4 + (1 - wake) * 0.35);
    this.eyeGlowU.uPower.value = open * (lerp(0.62, 0.36, wake) + pulse * 0.6 + roaring * 1.2 + sc * 0.35);

    this.fogU.uTime.value = calm ? 8 : time;
    this.fogU.uFog.value = lerp(0.10, 1, smooth(span(t, 0.4, 4.2))) * (1 - sc * 0.5) + bump * 0.8 + roaring * 0.8;
    this.emberU.uTime.value = time;
    this.emberU.uPull.value = sc * 0.55;
    this.emberU.uPower.value = calm ? 0 : smooth(span(t, 0.8, 3)) * (0.8 + roaring);
    this.sparkU.uTime.value = time;

    /* ---- sweep of light over the metal ---- */
    if (live && !calm) {
      if (time > this.sweepAt + 6.5) this.sweepAt = time;
      this.shared.uSweep.value = lerp(-0.4, 1.4, span(time - this.sweepAt, 0, 1.5));
    } else this.shared.uSweep.value = calm ? -1 : lerp(-0.4, 1.4, span(t, BEAT.pulse, BEAT.pulse + 0.95));

    /* ---- shock wave ---- */
    const wt = live ? span(roar, 0, 0.9) : span(t, BEAT.pulse, BEAT.pulse + 0.85);
    this.waveU.uT.value = outCubic(wt);
    this.waveU.uPower.value = wt > 0 && wt < 1 ? 1.25 : 0;
    this.wave.visible = wt > 0 && wt < 1;

    this.pose(t, sc, roaring);
    this.renderer.render(this.scene, this.camera);

    if (!live) {
      this.once('fa', t, BEAT.flashA, 'flash', 0.6);
      this.once('fb', t, BEAT.flashB, 'flash', 1);
      BEAT.letters.forEach((a, i) => this.once('l' + i, t, a, 'letter', i === 5 ? 1 : 0.75));
      this.once('d', t, BEAT.dumb, 'clank', 1);
      this.once('p', t, BEAT.pulse, 'pulse', 1);
      if (t >= BEAT.ui) this.sendUi();
      if (t >= BEAT.end && !this.frozen) {
        this.intro = -1;
        this.sweepAt = this.clock;
        this.blinkAt = this.clock + 1.4;
        this.sendDone();
      }
    }
  }

  /** Every metal piece: its flight in, its resting place, and how it blows apart on scroll. */
  private pose(t: number, sc: number, roaring: number) {
    const P = (id: string) => this.pieces.get(id)!;
    const lit = (p: Piece, v: number, h = 0) => { p.u.uLit.value = v; p.u.uHit.value = h; };
    const rest = (p: Piece) => {
      p.mesh.position.copy(p.home);
      p.mesh.rotation.set(0, 0, 0);
      p.mesh.scale.setScalar(1);
      p.mesh.visible = true;
    };
    const beat = 1 + roaring * 0.35;

    const ring = P('ring');
    rest(ring);
    ring.u.uArc.value = outCubic(span(t, BEAT.ring[0], BEAT.ring[1]));
    ring.mesh.visible = t > BEAT.ring[0];
    lit(ring, 0.92 * beat, hit(t, BEAT.pulse, 5) * 0.25);

    for (const [id, at, sx] of [['shardL', BEAT.shardL, -1], ['shardR', BEAT.shardR, 1]] as const) {
      const p = P(id), u = inQuad(span(t, at - 0.3, at));
      rest(p);
      p.mesh.visible = t > at - 0.3;
      p.mesh.position.x += (1 - u) * 4.2 * sx;
      p.mesh.position.y += (1 - u) * 1.5;
      p.mesh.rotation.z = (1 - u) * -0.9 * sx;
      lit(p, 0.95 * beat, hit(t, at, 7) * 0.7);
    }

    this.letters.forEach((p, i) => {
      const at = BEAT.letters[i], u = span(t, at - 0.36, at), f = inCubic(u);
      rest(p);
      p.mesh.visible = t > at - 0.36;
      const after = t - at;
      const rebound = after > 0 && after < 0.7 ? Math.sin(after * 26) * Math.exp(-after * 9) * 0.10 : 0;
      p.mesh.position.z += (1 - f) * 7.6 + rebound;
      p.mesh.position.y += (1 - f) * 0.5;
      p.mesh.rotation.set((1 - f) * 0.75, (1 - f) * (i - 2.5) * 0.12, (1 - f) * (i % 2 ? -0.30 : 0.30));
      lit(p, lerp(0.75, 1, u) * beat, hit(t, at, 6.5) * 0.95 + hit(t, BEAT.pulse, 6) * 0.2);
    });

    const bar = P('bar'), bu = outExpo(span(t, BEAT.bar - 0.1, BEAT.bar + 0.35));
    rest(bar);
    bar.mesh.visible = t > BEAT.bar - 0.1;
    bar.mesh.scale.x = Math.max(0.001, bu);
    lit(bar, 0.95 * beat, (1 - bu) * 0.8);

    this.fitness.forEach((p, i) => {
      const at = BEAT.fitness + i * 0.042, u = span(t, at, at + 0.34);
      rest(p);
      p.mesh.visible = t > at;
      p.mesh.rotation.x = (1 - outBack(u, 2.2)) * -1.5;
      p.mesh.position.z += (1 - outCubic(u)) * 1.1;
      lit(p, 1 * beat, hit(t, at + 0.2, 9) * 0.55);
    });

    for (const [id, s] of [['dumbL', -1], ['dumbR', 1]] as const) {
      const p = P(id), u = inQuad(span(t, BEAT.dumb - 0.42, BEAT.dumb));
      rest(p);
      p.mesh.visible = t > BEAT.dumb - 0.42;
      const after = t - BEAT.dumb;
      const kick = after > 0 && after < 0.6 ? Math.sin(after * 24) * Math.exp(-after * 9) * 0.07 : 0;
      p.mesh.position.x += ((1 - u) * 5.2 + kick) * s;
      p.mesh.position.z += (1 - u) * 2.2;
      p.mesh.rotation.z = (1 - u) * -2.4 * s;
      lit(p, 1 * beat, hit(t, BEAT.dumb, 6) * 0.8);
    }

    const low = P('low');
    rest(low);
    low.u.uArc.value = outCubic(span(t, BEAT.low[0], BEAT.low[1]));
    low.mesh.visible = t > BEAT.low[0];
    lit(low, 0.95 * beat, hit(t, BEAT.pulse, 5) * 0.5);

    // neon tube striking up
    const uni = P('unisex'), ut = t - BEAT.unisex;
    rest(uni);
    uni.mesh.visible = ut > 0;
    const strike = ut > 0.42 ? 1 : ut > 0.30 ? 0.35 : ut > 0.16 ? 1 : ut > 0.09 ? 0.15 : 0.8;
    lit(uni, strike * beat, ut > 0.42 ? hit(t, BEAT.unisex + 0.42, 4) * 0.35 : 0);
    uni.u.uGlow.value = 1.8;

    const g = smooth(span(t, 2.4, 4.9));
    this.glowU[0].uPower.value = (g * 0.62 + roaring * 0.6 + hit(t, BEAT.pulse, 4) * 0.5) * (1 - sc);
    this.glowU[1].uPower.value = (g * 0.16 + roaring * 0.25 + hit(t, BEAT.pulse, 5) * 0.3) * (1 - sc);

    /* ---- scroll: the badge breaks apart and burns off ---- */
    if (sc > 0.001) {
      const e = smooth(clamp(sc * 1.1));
      this.pieces.forEach((p) => {
        p.mesh.position.addScaledVector(p.burst, e * 0.75);
        p.mesh.rotation.x += p.spin.x * e * 0.8;
        p.mesh.rotation.y += p.spin.y * e * 0.8;
        p.mesh.rotation.z += p.spin.z * e * 0.8;
      });
    }
    this.shared.uDissolve.value = smooth(span(sc, 0.28, 0.92));
  }
}
