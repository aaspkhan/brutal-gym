import {
  AmbientLight, CanvasTexture, Color, CylinderGeometry, DirectionalLight, EquirectangularReflectionMapping, Fog, Group, LatheGeometry, Mesh,
  MeshStandardMaterial, PerspectiveCamera, PMREMGenerator, RingGeometry, Scene, SRGBColorSpace, Vector2, WebGLRenderer,
} from 'three';
import { clamp, damp } from './ease';

/** One unit = 100 mm. */
const SPEC: Record<string, { r: number; t: number; ring: string }> = {
  '25': { r: 2.25, t: 0.56, ring: '#e0242f' },
  '20': { r: 2.25, t: 0.48, ring: '#0a7cff' },
  '15': { r: 2.0, t: 0.42, ring: '#f2c230' },
  '10': { r: 1.62, t: 0.36, ring: '#2fae5a' },
  '5': { r: 1.15, t: 0.28, ring: '#f3f7fb' },
  '2.5': { r: 0.94, t: 0.22, ring: '#e0242f' },
  '1.25': { r: 0.78, t: 0.18, ring: '#9fb0c3' },
};
const SHAFT = 6.55, SLEEVE = 4.2, START = SHAFT + 0.32;

/** Studio reflections painted on a small canvas: dark room, two soft boxes, a blue kick. */
function studio() {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 128;
  const g = c.getContext('2d')!;
  g.fillStyle = '#0a0d12'; g.fillRect(0, 0, 256, 128);
  const box = (x: number, y: number, w: number, h: number, col: string) => {
    const k = g.createLinearGradient(0, y, 0, y + h);
    k.addColorStop(0, 'transparent'); k.addColorStop(0.3, col); k.addColorStop(0.7, col); k.addColorStop(1, 'transparent');
    g.fillStyle = k; g.fillRect(x, y, w, h);
  };
  box(20, 8, 90, 34, '#ffffff'); box(150, 14, 60, 26, '#cfe2ff'); box(196, 50, 60, 40, '#0a7cff'); box(0, 60, 26, 40, '#1b4f9a');
  g.fillStyle = '#05070a'; g.fillRect(0, 100, 256, 28);
  const t = new CanvasTexture(c);
  t.mapping = EquirectangularReflectionMapping;
  t.colorSpace = SRGBColorSpace;
  return t;
}

function faceTexture(kg: string) {
  const s = 512, c = document.createElement('canvas');
  c.width = c.height = s;
  const g = c.getContext('2d')!;
  g.translate(s / 2, s / 2);
  g.fillStyle = '#e9eff6';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fontStretch = 'condensed';
  const arc = (text: string, size: number, r: number, mid: number, gap: number) => {
    g.font = `900 ${size}px Saira, "Arial Narrow", sans-serif`;
    const w = [...text].map((ch) => g.measureText(ch).width * gap), sum = w.reduce((a, b) => a + b, 0);
    let a = mid - sum / r / 2;
    [...text].forEach((ch, i) => {
      a += w[i] / r / 2;
      g.save(); g.rotate(a); g.translate(0, -r); g.fillText(ch, 0, 0); g.restore();
      a += w[i] / r / 2;
    });
  };
  arc('BRUTAL', 84, 186, 0, 1.12);
  arc(`${kg} KG`, 84, 186, Math.PI, 1.12);
  const t = new CanvasTexture(c);
  t.colorSpace = SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

interface Disc { kg: string; pair: Group[]; x: number; to: number; out: boolean; wait: number }

/** The loaded bar in 3D. Give it one side's plates, inside to outside. */
export class Barbell {
  private r: WebGLRenderer;
  private scene = new Scene();
  private cam = new PerspectiveCamera(30, 1, 0.1, 80);
  private rig = new Group();
  private discs: Disc[] = [];
  private mats = new Map<string, { ring: MeshStandardMaterial; face: MeshStandardMaterial }>();
  private geos = new Map<string, { body: LatheGeometry; ring: RingGeometry; face: RingGeometry }>();
  private rubber = new MeshStandardMaterial({ color: 0x15191f, roughness: 0.62, metalness: 0.12 });
  private steel = new MeshStandardMaterial({ color: 0xc3ccd6, roughness: 0.24, metalness: 1 });
  private knurl = new MeshStandardMaterial({ color: 0x8b95a1, roughness: 0.5, metalness: 1 });
  private raf = 0; private last = 0; private idle = 0; private running = false;
  private tx = 0; private px = 0; private spin = 0;
  private collars: Group[] = [];
  private ro: ResizeObserver;

  constructor(private canvas: HTMLCanvasElement, private reduced: boolean, private onLand?: () => void) {
    this.r = new WebGLRenderer({ canvas, antialias: true, alpha: true });
    this.r.outputColorSpace = SRGBColorSpace;
    const pm = new PMREMGenerator(this.r), env = studio();
    this.scene.environment = pm.fromEquirectangular(env).texture;
    env.dispose(); pm.dispose();
    this.scene.fog = new Fog(new Color('#0c1118'), 15, 30);
    const key = new DirectionalLight(0xffffff, 2.2); key.position.set(4, 8, 7);
    const kick = new DirectionalLight(0x2f8dff, 2.6); kick.position.set(-3, 2, -6);
    this.scene.add(key, kick, new AmbientLight(0x9fb4d0, 0.35), this.rig);
    this.bar();
    this.ro = new ResizeObserver(() => this.resize());
    this.ro.observe(canvas);
    this.resize();
  }

  private bar() {
    const rod = (rad: number, len: number, x: number, m: MeshStandardMaterial) => {
      const o = new Mesh(new CylinderGeometry(rad, rad, len, 28), m);
      o.rotation.z = Math.PI / 2;
      o.position.x = x;
      this.rig.add(o);
    };
    rod(0.145, SHAFT * 2, 0, this.knurl);
    for (const s of [-1, 1]) {
      rod(0.26, SLEEVE, s * (SHAFT + SLEEVE / 2), this.steel);
      rod(0.42, 0.22, s * (SHAFT + 0.16), this.steel);
      const collar = new Group();
      const ring = new Mesh(new CylinderGeometry(0.44, 0.44, 0.34, 28), new MeshStandardMaterial({ color: 0x0a7cff, roughness: 0.35, metalness: 0.5 }));
      ring.rotation.z = Math.PI / 2;
      const lever = new Mesh(new CylinderGeometry(0.07, 0.07, 0.7, 12), this.steel);
      lever.position.set(0, 0.6, 0);
      collar.add(ring, lever);
      collar.userData.s = s;
      collar.position.x = s * (START + 0.25);
      this.rig.add(collar);
      this.collars.push(collar);
    }
  }

  private disc(kg: string) {
    const { r, t, ring } = SPEC[kg];
    if (!this.geos.has(kg)) {
      const h = t / 2, b = 0.07, big = r > 1.3;
      const web = h * (big ? 0.62 : 0.85), hub = big ? 0.62 : 0.46;
      const pts = [[0.27, -h], [hub, -h], [hub + 0.06, -web], [r * 0.8, -web], [r * 0.84, -h], [r - b, -h], [r, -h + b], [r, h - b], [r - b, h], [r * 0.84, h], [r * 0.8, web], [hub + 0.06, web], [hub, h], [0.27, h]];
      const body = new LatheGeometry(pts.map(([x, y]) => new Vector2(x, y)), 72);
      body.computeVertexNormals();
      this.geos.set(kg, { body, ring: new RingGeometry(r * 0.865, r * 0.925, 72), face: new RingGeometry(hub + 0.07, r * 0.8, 72) });
      this.mats.set(kg, {
        ring: new MeshStandardMaterial({ color: ring, roughness: 0.5, metalness: 0.1 }),
        face: new MeshStandardMaterial({ map: big ? faceTexture(kg) : null, transparent: true, roughness: 0.5, metalness: 0.2, visible: big }),
      });
      if (big) {
        // the ring's UVs span the outer circle, so the lettering sits on the web
        const f = this.geos.get(kg)!.face, p = f.attributes.position, uv = f.attributes.uv;
        for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / (r * 0.92) / 2 + 0.5, p.getY(i) / (r * 0.92) / 2 + 0.5);
      }
    }
    const g = this.geos.get(kg)!, m = this.mats.get(kg)!;
    const o = new Group();
    const body = new Mesh(g.body, this.rubber);
    body.rotation.z = Math.PI / 2;
    o.add(body);
    const big = r > 1.3, web = (t / 2) * (big ? 0.62 : 0.85);
    for (const s of [-1, 1]) {
      const ringM = new Mesh(g.ring, m.ring), face = new Mesh(g.face, m.face);
      ringM.rotation.y = face.rotation.y = (s * Math.PI) / 2;
      ringM.position.x = s * (t / 2 + 0.004);
      face.position.x = s * (web + 0.006);
      o.add(ringM, face);
    }
    return o;
  }

  set(side: readonly number[]) {
    const want = side.map(String), live = this.discs.filter((d) => !d.out);
    let same = 0;
    while (same < live.length && same < want.length && live[same].kg === want[same]) same++;
    live.slice(same).forEach((d, i, a) => { d.out = true; d.wait = (a.length - 1 - i) * 0.05; });
    let x = START;
    live.slice(0, same).forEach((d) => { x += SPEC[d.kg].t + 0.03; });
    want.slice(same).forEach((kg, i) => {
      const t = SPEC[kg].t, pair = [-1, 1].map(() => this.disc(kg));
      const d: Disc = { kg, pair, x: START + SLEEVE + 3.2, to: x + t / 2, out: false, wait: (live.length > same ? 0.28 : 0) + i * 0.13 };
      if (this.reduced) { d.x = d.to; d.wait = 0; }
      const turn = Math.random() * 0.5 - 0.25;
      pair.forEach((g) => { g.rotation.x = turn; g.visible = this.reduced; this.rig.add(g); });
      this.discs.push(d);
      x += t + 0.03;
    });
    this.end = Math.min(x, START + SLEEVE - 0.2);
    this.idle = 0;
    this.kick();
  }
  private end = START;

  pointer(x: number) { this.tx = clamp(x, -1, 1); this.idle = 0; this.kick(); }

  private resize() {
    const w = this.canvas.clientWidth, h = this.canvas.clientHeight;
    if (!w || !h) return;
    this.r.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
    this.r.setSize(w, h, false);
    this.cam.aspect = w / h;
    this.cam.updateProjectionMatrix();
    this.draw(0);
  }

  private kick() {
    if (this.running) return;
    this.running = true;
    this.last = performance.now();
    const loop = (now: number) => {
      const dt = clamp((now - this.last) / 1000, 0, 0.05);
      this.last = now;
      this.idle += dt;
      this.draw(dt);
      // nothing moves any more: stop drawing until the next change
      if (this.idle > 2.4) { this.running = false; return; }
      this.raf = requestAnimationFrame(loop);
    };
    this.raf = requestAnimationFrame(loop);
  }

  private draw(dt: number) {
    for (const d of [...this.discs]) {
      if (d.wait > 0) { d.wait -= dt; this.idle = 0; if (d.wait > 0) continue; }
      const goal = d.out ? START + SLEEVE + 3.6 : d.to, before = Math.abs(d.x - goal);
      d.x = d.out ? d.x + dt * (4 + (d.x - START) * 5) : damp(d.x, goal, 11, dt);
      if (!d.out && before > 0.12 && Math.abs(d.x - goal) <= 0.12) this.onLand?.();
      if (Math.abs(d.x - goal) > 0.01) this.idle = 0;
      d.pair.forEach((g, i) => { g.visible = true; g.position.x = d.x * (i ? 1 : -1); });
      if (d.out && d.x >= goal) {
        d.pair.forEach((g) => this.rig.remove(g));
        this.discs.splice(this.discs.indexOf(d), 1);
      }
    }
    for (const c of this.collars) c.position.x = c.userData.s * damp(Math.abs(c.position.x), this.end + 0.2, this.reduced ? 99 : 7, dt || 0.016);
    this.px = damp(this.px, this.tx, 5, dt);
    this.spin = this.px * 0.16;
    this.rig.rotation.y = this.spin;
    // stand by the right-hand sleeve and look along the bar; step back on narrow screens
    const a = this.cam.aspect, back = a > 1.9 ? 1 : a > 1.3 ? 1.14 : 1.3;
    this.cam.position.set(12.6 * back, 3.1 * back, 9.4 * back);
    this.cam.lookAt(a > 1.9 ? 4.9 : 6.6, -0.12, 0);
    this.r.render(this.scene, this.cam);
  }

  dispose() {
    cancelAnimationFrame(this.raf);
    this.running = true;
    this.ro.disconnect();
    this.scene.traverse((o) => { (o as Mesh).geometry?.dispose(); });
    this.mats.forEach((m) => { m.face.map?.dispose(); m.face.dispose(); m.ring.dispose(); });
    this.scene.environment?.dispose();
    this.r.dispose();
  }
}
